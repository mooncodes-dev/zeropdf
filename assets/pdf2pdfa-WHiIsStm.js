import"./i18n-p-h3LJ5j.js";import{r as y,o as I}from"./tool-ui-C5uGWDUN.js";import{e as A,h as S,j as v}from"./ui-BaPZ-29a.js";import{o as C,r as R,c as $,j as B,s as M,b as T}from"./tool-CyVOu4BF.js";import{P as Z,f as u}from"./pdflib-DhW6maAd.js";import"./mammoth-C52_N8iX.js";import"./jszip-DA_LhFXk.js";import"./pdfjs-C075cjKM.js";function X(h,c){const r=c.lang==="en";let d;y(h,c.tool,{accept:".pdf,application/pdf",multiple:!1,buildOptions(){return d=S("dpi",[{value:"150",label:r?"150 DPI (recommended)":"150 DPI (권장)"},{value:"200",label:r?"200 DPI (higher quality)":"200 DPI (고화질)"},{value:"300",label:r?"300 DPI (archive, large)":"300 DPI (보관용, 큰 용량)"}],"150"),{el:I([v(r?"Image resolution":"페이지 해상도",d)]),read:()=>({dpi:parseInt(d.value,10)})}},async run(b,g,D){const P=b[0],n=await C(new Uint8Array(await P.arrayBuffer())),p=n.numPages,t=await Z.create();for(let e=1;e<=p;e++){D.progress((e-1)/p,`${r?"Page":"페이지"} ${e}/${p} · ${g.dpi} DPI`);const a=(await n.getPage(e)).getViewport({scale:1}),{canvas:s}=await R(n,e,{dpi:g.dpi}),i=await $(s,"image/jpeg",.86),m=await t.embedJpg(i);t.addPage([a.width,a.height]).drawImage(m,{x:0,y:0,width:a.width,height:a.height})}try{n.destroy()}catch{}D.progress(.9,r?"Writing PDF/A metadata…":"PDF/A 메타데이터 작성 중…");const l=new Date,x=l.toISOString().replace(/\.\d{3}Z$/,"Z"),f=P.name.replace(/\.pdf$/i,"");t.setTitle(f),t.setProducer("ZeroPDF"),t.setCreator("ZeroPDF"),t.setCreationDate(l),t.setModificationDate(l);try{t.catalog.set(u.of("Lang"),c.lib.PDFString.of("ko-KR"))}catch{}try{const e=await B("sRGB.icc"),o=t.context,a=o.register(o.flateStream(e,{N:3,Alternate:"DeviceRGB"})),s=o.obj({Type:"OutputIntent",S:"GTS_PDFA1",OutputConditionIdentifier:"sRGB IEC61966-2.1",Info:"sRGB IEC61966-2.1",RegistryName:"http://www.color.org",DestOutputProfile:a}),i=o.obj([]);i.push(s),t.catalog.set(u.of("OutputIntents"),i)}catch(e){console.warn("output intent failed",e)}try{const o=`<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/">
   <pdfaid:part>2</pdfaid:part>
   <pdfaid:conformance>B</pdfaid:conformance>
  </rdf:Description>
  <rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/">
   <dc:title><rdf:Alt><rdf:li xml:lang="x-default">${(m=>String(m).replace(/[<>&]/g,w=>({"<":"&lt;",">":"&gt;","&":"&amp;"})[w]))(f)}</rdf:li></rdf:Alt></dc:title>
   <dc:creator><rdf:Seq><rdf:li>ZeroPDF</rdf:li></rdf:Seq></dc:creator>
   <dc:description><rdf:Alt><rdf:li xml:lang="x-default">Converted to PDF/A-2b structure with ZeroPDF</rdf:li></rdf:Alt></dc:description>
  </rdf:Description>
  <rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/">
   <xmp:CreatorTool>ZeroPDF</xmp:CreatorTool>
   <xmp:Producer>ZeroPDF</xmp:Producer>
   <xmp:CreateDate>${x}</xmp:CreateDate>
   <xmp:ModifyDate>${x}</xmp:ModifyDate>
  </rdf:Description>
  <rdf:Description rdf:about="" xmlns:pdf="http://ns.adobe.com/pdf/1.3/">
   <pdf:Producer>ZeroPDF</pdf:Producer>
  </rdf:Description>
 </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`,a=t.context,s=a.stream(o,{Type:"Metadata",Subtype:"XML"}),i=a.register(s);t.catalog.set(u.of("Metadata"),i)}catch(e){console.warn("xmp failed",e)}const F=await M(t);return{items:[{name:`${f}_PDFA.pdf`,blob:T(F)}],extra:A(`<p class="result-note">${r?"PDF/A-2b structure: image-only pages, sRGB output intent, XMP metadata.":"PDF/A-2b 구조: 이미지 전용 페이지 · sRGB 출력 의도 · XMP 메타데이터 · 암호/글꼴/투명도 제거"}</p>`)}}})}export{X as mount};
