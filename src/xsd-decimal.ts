/** A NUMBER IN XSD:DECIMAL'S LEXICAL FORM (0.237, found in the review of PR #68, 2026-12-23). `String(n)` writes a number
 *  below 1e-6, or from 1e21, in scientific notation, 5e-8, which xsd:decimal refuses, so a receipt holding one did not
 *  conform. The same digits JavaScript writes, the point moved: 5e-8 is 0.00000005 and 1.5e21 is 1500000000000000000000.
 *  A value that is not finite has no decimal form and keeps its text: refusing it here would stop the run whose receipt
 *  this is, and the receipt's SHACL check is what finds it. */
export function xsdDecimal(n:number):string{
  const s=String(n),m=/^(-?)(\d)(?:\.(\d+))?e([+-]\d+)$/.exec(s);
  if(!m)return s;
  const [,sign,lead,rest='',e]=m as unknown as [string,string,string,string|undefined,string];
  const digits=lead+(rest??''),exp=Number(e);
  if(exp<0)return `${sign}0.${'0'.repeat(-exp-1)}${digits}`;
  const point=exp+1;
  return sign+(digits.length<=point?digits+'0'.repeat(point-digits.length):`${digits.slice(0,point)}.${digits.slice(point)}`);
}
