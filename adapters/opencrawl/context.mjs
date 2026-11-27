// Explicit read-only context retrieval. Kept separate from the legacy adapter
// while its independent review is pending. No board/capture tools are invoked.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { ListToolsResultSchema, CallToolResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { endpointURL } from "./client.mjs";

const hash = value => createHash("sha256").update(value).digest("hex");
const names = ["opencrawl_search_v1", "opencrawl_search", "search"];
const failure = reason => ({schema_version:"1",status:"UNAVAILABLE",reason,evidence:[]});
export function redact(value, token = "") {
  return (token ? value.replaceAll(token, "[REDACTED]") : value)
    .replace(/-----BEGIN [^-]*PRIVATE KEY-----[\s\S]*?(?:-----END [^-]*PRIVATE KEY-----|$)/g,"[REDACTED]")
    .replace(/(bearer\s+|(?:token|password|secret|api[_-]?key)\s*[:=]\s*)[^\s"'<>]+/gi,"$1[REDACTED]")
    .replace(/\b(?:gh[pousr]_[A-Za-z0-9_]{16,}|github_pat_[A-Za-z0-9_]{16,}|AKIA[A-Z0-9]{16}|sk-[A-Za-z0-9_-]{16,})\b/g,"[REDACTED]")
    .replace(/https?:\/\/[^/\s@]+@[^\s]+/g,"[REDACTED_URL]")
    .replace(/[\x00-\x08\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,"");
}
function canonical(value, depth = 0) {
  if (depth > 16) throw Error("schema");
  if (Array.isArray(value)) return value.map(v => canonical(v,depth+1));
  if (value && typeof value === "object") return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k],depth+1)]));
  return value;
}
// Never compile remote regexes/$refs or let the SDK cache remote output-schema
// validators. Support a bounded primitive subset; other schemas fail closed.
function primitive(schema, value) {
  if (!schema || typeof schema !== "object" || Array.isArray(schema)) return false;
  const allowed = ["type","title","description","default","enum","const","minLength","maxLength","minimum","maximum"];
  if (Object.keys(schema).some(k=>!allowed.includes(k))) return false;
  if (schema.type !== (typeof value === "number" ? "integer" : typeof value)) return false;
  if ("enum" in schema && (!Array.isArray(schema.enum) || schema.enum.length > 40 || !schema.enum.includes(value))) return false;
  if ("const" in schema && schema.const !== value) return false;
  for (const key of ["minLength","maxLength","minimum","maximum"]) if (key in schema && (!Number.isSafeInteger(schema[key]) || schema[key] < 0)) return false;
  if (typeof value === "string" && ((schema.minLength??0)>[...value].length || (schema.maxLength??4000)<[...value].length)) return false;
  if (typeof value === "number" && ((schema.minimum??0)>value || (schema.maximum??40)<value)) return false;
  return true;
}
export function searchArguments(schema, query) {
  if (JSON.stringify(schema).length > 16384 || schema?.type !== "object" || !schema.properties || Array.isArray(schema.properties)) throw Error("schema");
  if (Object.keys(schema).some(k=>!["type","properties","required","additionalProperties","title","description","$schema","$id"].includes(k))) throw Error("schema");
  if ("additionalProperties" in schema && typeof schema.additionalProperties !== "boolean") throw Error("schema");
  if (!Array.isArray(schema.required) || !schema.required.includes("query") || schema.required.some(k=>k!=="query") || Object.keys(schema.properties).length>64) throw Error("schema");
  if (!primitive(schema.properties.query,query)) throw Error("schema");
  const args={query};
  for (const [key,value] of Object.entries({limit:5,excerptChars:800,includeToolOutputs:false,includeCurrentSession:false})) {
    if (key in schema.properties) { if (!primitive(schema.properties[key],value)) throw Error("schema"); args[key]=value; }
  }
  return args;
}
function normalize(result, token) {
  if (result.isError) throw Error("remote_error");
  let body=result.structuredContent;
  if (!body) {
    const text=result.content?.find(c=>c.type==="text")?.text;
    try {body=JSON.parse(text);} catch {throw Error("response");}
  }
  if (!body || !Array.isArray(body.results) || body.results.length>40) throw Error("response");
  const evidence=[], seen=new Set();
  for (const item of body.results.slice(0,5)) {
    if (!item || typeof item.id!=="string" || !/^(sessions|memories|connectors):[A-Za-z0-9_:-]{1,256}$/.test(item.id) || redact(item.id,token)!==item.id || typeof item.text!=="string") throw Error("response");
    if (seen.has(item.id)) continue; seen.add(item.id);
    const excerpt=redact(item.text,token).slice(0,1000);
    const stamp=item.provenance?.timestamp??item.provenance?.modifiedAt;
    evidence.push({remote_id:item.id,source_type:item.id.split(":")[0],redacted_excerpt:excerpt,content_sha256:hash(excerpt),source_timestamp:typeof stamp==="string"&&Number.isFinite(Date.parse(stamp))?new Date(stamp).toISOString():"",remote_version:typeof item.version==="string"&&/^[a-f0-9]{64}$/.test(item.version)?item.version:"",trust_level:"untrusted"});
  }
  const partial=body.partial!==false || body.truncated!==false || body.results.length>5 || Boolean(body.next);
  const session=body.searchContext?.currentSessionStatus;
  return {status:partial?"PARTIAL":"AVAILABLE",reason:partial?"bounded_or_partial_search":"bounded_search",evidence,privacy_status:body.searchContext?.toolOutputsIncluded===false?"server_reports_tool_outputs_excluded":"server_defaults_unconfirmed",current_session_status:["excluded","included","unavailable"].includes(session)?session:"unconfirmed"};
}
export async function fetchContext(endpoint, query, {token="",timeout=5000}={}) {
  let client;
  try {
    const url=endpointURL(endpoint);
    if (!Number.isInteger(timeout)||timeout<20||timeout>10000||typeof query!=="string"||query.length<1||query.length>256||/[\x00-\x1f]/.test(query)||redact(query,token)!==query||token&&(endpoint.includes(token)||decodeURIComponent(url.pathname).includes(token))) return failure("invalid_request");
    const boundedFetch=async(input,init)=>{
      const requested=new URL(input instanceof Request?input.url:input);
      if(requested.href!==url.href)throw Error("endpoint_changed");
      const response=await fetch(input,{...init,redirect:"error",signal:AbortSignal.any([...(init?.signal?[init.signal]:[]),AbortSignal.timeout(timeout)])});
      if (response.headers.get("content-type")?.includes("text/event-stream")) throw Error("streaming");
      let size=0;const chunks=[];
      if(response.body)for await(const chunk of response.body){size+=chunk.length;if(size>1048576)throw Error("budget");chunks.push(chunk);}
      return new Response(Buffer.concat(chunks),{status:response.status,headers:response.headers});
    };
    client=new Client({name:"atlas-context",version:"0.1.0"},{capabilities:{}});
    const transport=new StreamableHTTPClientTransport(url,{fetch:boundedFetch,requestInit:{headers:token?{Authorization:`Bearer ${token}`}:{},redirect:"error"},reconnectionOptions:{maxRetries:0,initialReconnectionDelay:100,maxReconnectionDelay:100,reconnectionDelayGrowFactor:1}});
    await client.connect(transport,{timeout});
    // request() uses the public SDK transport without listTools()'s automatic
    // remote outputSchema compilation. We validate our restricted result below.
    let cursor;const cursors=new Set(),tools=[];
    for(let page=0;;page++){
      if(page>=16)throw Error("discovery");
      const result=await client.request({method:"tools/list",params:cursor?{cursor}:{}},ListToolsResultSchema,{timeout});
      tools.push(...result.tools);if(tools.length>128)throw Error("discovery");
      cursor=result.nextCursor;if(!cursor)break;if(cursors.has(cursor))throw Error("discovery");cursors.add(cursor);
    }
    const selected=names.map(n=>tools.find(t=>t.name===n)).find(Boolean);
    if(!selected)return failure("no_supported_search");
    if(tools.filter(t=>t.name===selected.name).length!==1)return failure("ambiguous_tool");
    let args,schema;
    try {schema=JSON.stringify(canonical(selected.inputSchema));args=searchArguments(selected.inputSchema,query);}catch{return failure("unsupported_schema");}
    const response=await client.request({method:"tools/call",params:{name:selected.name,arguments:args}},CallToolResultSchema,{timeout});
    const body=normalize(response,token);
    const normalized={schema_version:"1",...body,tool:selected.name,tool_schema_sha256:hash(schema),server_version:redact(client.getServerVersion()?.version??"unknown",token).slice(0,128),adapter_version:"atlas-context/1 mcp-sdk/1.32.2",fetched_at:new Date().toISOString()};
    if(token&&JSON.stringify(normalized).includes(token))return failure("context_unavailable");
    return normalized;
  } catch {return failure("context_unavailable");}
  finally {if(client)await client.close().catch(()=>{});}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  let raw="";
  try {
    for await(const chunk of process.stdin){raw+=chunk;if(Buffer.byteLength(raw)>16384)throw Error();}
    const request=JSON.parse(raw);
    const result=await fetchContext(request.endpoint,request.query,{token:process.env.ATLAS_OPENCRAWL_TOKEN});
    process.stdout.write(JSON.stringify(result)+"\n");
  } catch {process.stdout.write(JSON.stringify(failure("invalid_request"))+"\n");}
}
