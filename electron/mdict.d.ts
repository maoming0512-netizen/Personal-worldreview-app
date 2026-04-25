declare module 'js-mdict' {
  export class MDX {
    constructor(filePath: string)
    lookup(word: string): { keyText: string; definition: string | null } | undefined
    lookupAll(word: string): Array<{ keyText: string; definition: string | null }>
  }
}
