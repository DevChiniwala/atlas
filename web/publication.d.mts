import type { Metadata } from "next";
export const publicPaths: readonly string[];
export const socialMetadata: NonNullable<Metadata["openGraph"]>;
export function publicationOrigin(value?: string): string | null;
export function publicMetadataFor(route: string): Metadata;
