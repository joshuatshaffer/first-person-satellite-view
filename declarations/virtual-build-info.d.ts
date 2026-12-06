declare module "virtual:build-info" {
  export const buildUrl: string | undefined;
  export const buildDate: string | undefined;
  export const commitUrl: string | undefined;
  export const commitAbbrevHash: string | undefined;
}
