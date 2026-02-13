declare module 'piexifjs' {
  const piexif: {
    load(data: string): any;
    dump(exifObj: any): string;
    insert(exifBytes: string, data: string): string;
    remove(data: string): string;
  };
  export default piexif;
}
