// Signature checks and conservative rejection of active PDF features.
// Always download PDFs as attachments. This is not an antivirus scanner.
export function extension(bytes: Uint8Array, type: string, bucket: string) {
  if (bytes.length < 16 || bytes.length > 5 * 1024 * 1024) return null;
  const matches = (...header: number[]) => header.every((n,i)=>bytes[i]===n);
  if (type==='application/pdf' && matches(37,80,68,70,45)) {
    const text=new TextDecoder('latin1').decode(bytes);
    if (!/%%EOF\s*$/.test(text) || /\/(?:JavaScript|JS|Launch|EmbeddedFile|OpenAction|RichMedia|XFA|AA|Encrypt)\b/i.test(text)) return null;
    return 'pdf';
  }
  if (bucket!=='rb-media') return null;
  if (type==='image/png' && matches(137,80,78,71,13,10,26,10) && bytes.length>=45 &&
      new TextDecoder().decode(bytes.slice(12,16))==='IHDR' && new TextDecoder().decode(bytes.slice(-8,-4))==='IEND') return 'png';
  if (type==='image/jpeg' && matches(255,216,255) && bytes.at(-2)===255 && bytes.at(-1)===217) return 'jpg';
  if (type==='image/webp' && matches(82,73,70,70) && new TextDecoder().decode(bytes.slice(8,12))==='WEBP' &&
      new DataView(bytes.buffer,bytes.byteOffset,bytes.length).getUint32(4,true)===bytes.length-8) return 'webp';
  return null;
}
