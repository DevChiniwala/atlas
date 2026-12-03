const originalCases=[
 ['rename field','export interface A { userId:string }','export interface A { subjectId:string }','export const f=(a:A)=>a.userId',true],
 ['remove field','export interface A { id:string; name:string }','export interface A { id:string }','export const f=(a:A)=>a.name',true],
 ['change field type','export interface A { id:string }','export interface A { id:number }','export const f=(a:A)=>a.id.toUpperCase()',true],
 ['required field added','export interface A { id:string }','export interface A { id:string; name:string }','export const f:A={id:"1"}',true],
 ['narrow union','export type A="a"|"b"','export type A="a"','export const f:A="b"',true],
 ['function argument added','export function A(a:string){return a}','export function A(a:string,b:number){return a+b}','export const f=A("x")',true],
 ['function argument changed','export function A(a:string){return a}','export function A(a:number){return a}','export const f=A("x")',true],
 ['function return changed','export function A(){return {id:"a"}}','export function A(){return {subject:"a"}}','export const f=A().id',true],
 ['enum member removed','export enum A {One,Two}','export enum A {One}','export const f=A.Two',true],
 ['schema field changed','export interface A { version:1; body:string }','export interface A { version:2; body:string }','export const f:A={version:1,body:"x"}',true],
 ['optional field added','export interface A { id:string }','export interface A { id:string; name?:string }','export const f:A={id:"x"}',false],
 ['union widened','export type A="a"','export type A="a"|"b"','export const f:A="a"',false],
 ['optional argument added','export function A(a:string){return a}','export function A(a:string,b?:number){return a}','export const f=A("x")',false],
 ['enum member added','export enum A {One}','export enum A {One,Two}','export const f=A.One',false],
 ['readonly removed','export interface A { readonly id:string }','export interface A { id:string }','export const f=(a:A)=>a.id',false],
 ['field widened','export interface A { id:"x" }','export interface A { id:string }','export const f:A={id:"x"}',false],
 ['extra export','export type A=string','export type A=string;export const extra=1','export const f:A="x"',false],
 ['optional property relaxed','export interface A { id:string; name:string }','export interface A { id:string; name?:string }','export const f:A={id:"x",name:"n"}',false],
 ['function compatible body','export function A(a:string){return a}','export function A(a:string){return a.toUpperCase()}','export const f=A("x")',false],
 ['type alias equivalence','export type A=string','export type A=StringAlias;type StringAlias=string','export const f:A="x"',false]
];

export const fixtures=originalCases.map(([name,base,left,consumer,conflict])=>({
 id:name.replaceAll(' ','-'),name,label:conflict?'contract_conflict':'compatible',
 base:{'api.ts':base+'\n','consumer.ts':'export {};\n'},left:{'api.ts':left+'\n'},right:{'consumer.ts':`import {A} from './api';${consumer}\n`},
 expected:{classification:conflict?'CONTRACT_BREAK':'NO_DETECTED_CONFLICT',git_clean:true,overlap:[],oracle:{base:0,left:0,right:0,candidate:conflict?1:0},gate:conflict?'FAIL':'PASS'}
}));
fixtures.push(
 {id:'independent-features',name:'independent feature files',label:'compatible',base:{'api.ts':'export const anchor=1;\n'},left:{'left.ts':'export const left=1;\n'},right:{'right.ts':'export const right=2;\n'},expected:{classification:'NO_DETECTED_CONFLICT',git_clean:true,overlap:[],oracle:{base:0,left:0,right:0,candidate:0},gate:'PASS'}},
 {id:'textual-conflict',name:'same-file textual conflict',label:'textual_conflict',base:{'api.ts':'export const value=1;\n'},left:{'api.ts':'export const value=2;\n'},right:{'api.ts':'export const value=3;\n'},expected:{classification:'TEXTUAL_CONFLICT',git_clean:false,overlap:['api.ts'],oracle:{base:0,left:0,right:0,candidate:null},gate:'FAIL'}},
 {id:'individual-branch-error',name:'individual branch already broken',label:'invalid_baseline',base:{'api.ts':'export const value=1;\n'},left:{'left.ts':'export const bad:string=1;\n'},right:{'right.ts':'export const right=2;\n'},expected:{classification:'UNKNOWN',git_clean:true,overlap:[],oracle:{base:0,left:1,right:0,candidate:1},gate:'FAIL'}},
 {id:'unsupported-configuration',name:'noCheck configuration cannot verify',label:'unsupported',base:{'api.ts':'export const value=1;\n','tsconfig.json':'{"compilerOptions":{"noCheck":true}}\n'},left:{'left.ts':'export const left=1;\n'},right:{'right.ts':'export const right=2;\n'},expected:{classification:'UNKNOWN',git_clean:true,overlap:[],oracle:{base:0,left:0,right:0,candidate:0},gate:'NOT_VERIFIED'}}
);
