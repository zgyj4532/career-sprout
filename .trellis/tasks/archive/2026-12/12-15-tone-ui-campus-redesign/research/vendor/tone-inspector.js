/* Tone UI v12.0.0 — Zero-Dependency Browser Visual Inspector (window.__toneInspector, MIT) */
(()=>{var ve="12.0.0",oe="data-tone-inspector-root",Te={transparent:{r:0,g:0,b:0,a:0},black:{r:0,g:0,b:0,a:1},white:{r:255,g:255,b:255,a:1},gray:{r:128,g:128,b:128,a:1},grey:{r:128,g:128,b:128,a:1},silver:{r:192,g:192,b:192,a:1},red:{r:255,g:0,b:0,a:1},blue:{r:0,g:0,b:255,a:1},green:{r:0,g:128,b:0,a:1}};function L(t){return Math.max(0,Math.min(255,Math.round(t)))}function q(t){return Math.max(0,Math.min(1,t))}function ce(t,e,n){let o=n;return o<0&&(o+=1),o>1&&(o-=1),o<1/6?t+(e-t)*6*o:o<1/2?e:o<2/3?t+(e-t)*(2/3-o)*6:t}function H(t){let e=Math.max(0,Math.min(1,t)),n=e<=.0031308?12.92*e:1.055*Math.pow(e,1/2.4)-.055;return L(n*255)}function de(t){let e=Math.max(0,Math.min(1,t));return e<=.04045?e/12.92:Math.pow((e+.055)/1.055,2.4)}function be(t,e,n,o){let r=t+.3963377774*e+.2158037573*n,i=t-.1055613458*e-.0638541728*n,a=t-.0894841775*e-1.291485548*n,u=r*r*r,s=i*i*i,l=a*a*a,c=4.0767416621*u-3.3077115913*s+.2309699292*l,d=-1.2684380046*u+2.6097574011*s-.3413193965*l,b=-.0041960863*u-.7034186147*s+1.707614701*l;return{r:H(c),g:H(d),b:H(b),a:q(o)}}function Ee(t){if(t==="none")return 0;let e=t.match(/^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(deg|rad|grad|turn)?$/i);if(!e)return null;let n=Number.parseFloat(e[1]);if(!Number.isFinite(n))return null;let o=(e[2]??"deg").toLowerCase();return o==="rad"?n*180/Math.PI:o==="grad"?n*.9:o==="turn"?n*360:n}function j(t,e){if(t==="none")return 0;let n=t.endsWith("%"),o=Number.parseFloat(n?t.slice(0,-1):t);return Number.isFinite(o)?n?o/100*e:o:null}function ue(t){if(t===void 0)return 1;if(t==="none")return 0;let e=t.endsWith("%"),n=Number.parseFloat(e?t.slice(0,-1):t);return Number.isFinite(n)?q(e?n/100:n):null}var ne;function ke(t){if(typeof document>"u")return null;if(ne===void 0)try{let n=document.createElement("canvas");n.width=1,n.height=1,ne=n.getContext("2d",{willReadFrequently:!0})}catch{ne=null}let e=ne;if(!e)return null;try{if(e.fillStyle="#010203",e.fillStyle=t,e.fillStyle==="#010203"&&(e.fillStyle="#040506",e.fillStyle=t,e.fillStyle==="#040506"))return null;e.clearRect(0,0,1,1),e.fillRect(0,0,1,1);let o=e.getImageData(0,0,1,1).data;return{r:o[0]??0,g:o[1]??0,b:o[2]??0,a:q((o[3]??255)/255)}}catch{return null}}function S(t){if(!t)return null;let e=t.trim().toLowerCase();if(!e)return null;let n=Te[e];if(n)return{...n};if(e.startsWith("#")){let s=e.slice(1);if(!/^[0-9a-f]+$/.test(s))return null;if(s.length===3||s.length===4){let l=Number.parseInt(s[0]+s[0],16),c=Number.parseInt(s[1]+s[1],16),d=Number.parseInt(s[2]+s[2],16),b=s.length===4?Number.parseInt(s[3]+s[3],16)/255:1;return{r:l,g:c,b:d,a:b}}if(s.length===6||s.length===8){let l=Number.parseInt(s.slice(0,2),16),c=Number.parseInt(s.slice(2,4),16),d=Number.parseInt(s.slice(4,6),16),b=s.length===8?Number.parseInt(s.slice(6,8),16)/255:1;return{r:l,g:c,b:d,a:b}}return null}let o=e.match(/^rgba?\(\s*([\d.]+)(%?)\s*[,\s]\s*([\d.]+)(%?)\s*[,\s]\s*([\d.]+)(%?)(?:\s*[,/]\s*([\d.]+)(%?))?\s*\)$/);if(o){let s=o[2]==="%"?Number.parseFloat(o[1])/100*255:Number(o[1]),l=o[4]==="%"?Number.parseFloat(o[3])/100*255:Number(o[3]),c=o[6]==="%"?Number.parseFloat(o[5])/100*255:Number(o[5]),d=o[7]!==void 0?o[8]==="%"?Number.parseFloat(o[7])/100:Number.parseFloat(o[7]):1;return[s,l,c,d].some(b=>Number.isNaN(b))?null:{r:L(s),g:L(l),b:L(c),a:q(d)}}let r=e.match(/^hsla?\(\s*([\d.]+)(?:deg)?\s*[,\s]\s*([\d.]+)%\s*[,\s]\s*([\d.]+)%(?:\s*[,/]\s*([\d.]+)(%?))?\s*\)$/);if(r){let s=(Number.parseFloat(r[1])%360+360)%360/360,l=Number.parseFloat(r[2])/100,c=Number.parseFloat(r[3])/100,d=r[4]!==void 0?r[5]==="%"?Number.parseFloat(r[4])/100:Number.parseFloat(r[4]):1;if([s,l,c,d].some(x=>Number.isNaN(x)))return null;let b=c,y=c,T=c;if(l!==0){let x=c<.5?c*(1+l):c+l-c*l,E=2*c-x;b=ce(E,x,s+1/3),y=ce(E,x,s),T=ce(E,x,s-1/3)}return{r:L(b*255),g:L(y*255),b:L(T*255),a:q(d)}}let i=e.match(/^oklch\(\s*([^\s/]+)\s+([^\s/]+)\s+([^\s/]+)(?:\s*\/\s*([^\s/]+))?\s*\)$/);if(i){let s=j(i[1],1),l=j(i[2],.4),c=Ee(i[3]),d=ue(i[4]);if(s===null||l===null||c===null||d===null)return null;let b=c*Math.PI/180;return be(s,l*Math.cos(b),l*Math.sin(b),d)}let a=e.match(/^oklab\(\s*([^\s/]+)\s+([^\s/]+)\s+([^\s/]+)(?:\s*\/\s*([^\s/]+))?\s*\)$/);if(a){let s=j(a[1],1),l=j(a[2],.4),c=j(a[3],.4),d=ue(a[4]);return s===null||l===null||c===null||d===null?null:be(s,l,c,d)}let u=e.match(/^color\(\s*(srgb|srgb-linear|display-p3)\s+([^\s/]+)\s+([^\s/]+)\s+([^\s/]+)(?:\s*\/\s*([^\s/]+))?\s*\)$/);if(u){let s=u[1],l=j(u[2],1),c=j(u[3],1),d=j(u[4],1),b=ue(u[5]);if(l===null||c===null||d===null||b===null)return null;if(s==="srgb")return{r:L(l*255),g:L(c*255),b:L(d*255),a:b};if(s==="srgb-linear")return{r:H(l),g:H(c),b:H(d),a:b};let y=de(l),T=de(c),x=de(d),E=1.2249401763*y-.2249401763*T,G=-.0420569547*y+1.0420569547*T,z=-.0196375546*y-.0786360456*T+1.0982736002*x;return{r:H(E),g:H(G),b:H(z),a:b}}return ke(e)}function pe(t){return L(t).toString(16).padStart(2,"0")}function V(t){return`#${pe(t.r)}${pe(t.g)}${pe(t.b)}`}function we(t,e){if(t.a>=.999)return{r:t.r,g:t.g,b:t.b,a:1};let n=q(t.a);return{r:t.r*n+e.r*(1-n),g:t.g*n+e.g*(1-n),b:t.b*n+e.b*(1-n),a:1}}function me(t){let e=L(t)/255;return e<=.03928?e/12.92:Math.pow((e+.055)/1.055,2.4)}function D(t){return .2126*me(t.r)+.7152*me(t.g)+.0722*me(t.b)}function Ie(t,e){let n=D(t),o=D(e),r=Math.max(n,o),i=Math.min(n,o);return(r+.05)/(i+.05)}function Se(t,e){return t>=24||t>=18.66&&e>=700}var Ne=new Set(["serif","ui-serif","times","times new roman","georgia","cambria","palatino","palatino linotype","garamond","baskerville","simsun","nsimsun","\u5B8B\u4F53","songti sc","stsong","fangsong","kaiti","arial","comic sans ms","cal sans"]),Re=new Set(["tone mono","ibm plex mono","ui-monospace","sfmono-regular","menlo","monaco","consolas","monospace","jetbrains mono","fira code"]);function ge(t){let n=t.split(",").map(r=>r.trim().replace(/^["']|["']$/g,"")).filter(Boolean)[0]??"",o=n.toLowerCase();return o?Re.has(o)?{banned:!1,primaryFamily:n,isMonospace:!0}:Ne.has(o)?{banned:!0,primaryFamily:n,matchedBanned:n,isMonospace:!1}:/(?:^|\b)(?:times new roman|simsun|nsimsun|songti|stsong|cal sans)\b/i.test(o)?{banned:!0,primaryFamily:n,matchedBanned:n,isMonospace:!1}:{banned:!1,primaryFamily:n,isMonospace:!1}:{banned:!1,primaryFamily:"",isMonospace:!1}}function $e(t){let e=[],{fontSizePx:n,fontWeight:o,textTransform:r,letterSpacingPx:i}=t;return Number.isFinite(n)&&n>0&&n<11.9&&e.push({kind:"micro-font-size",severity:"error",message:`Visible text renders at ${n.toFixed(1)}px, below Tone UI's 12px floor`,measured:`${n.toFixed(1)}px`,expected:">= 12px (--tone-text-xs / --tone-text-sm)",suggestion:"Raise font-size to at least 12px (--tone-text-xs) or 13px (--tone-text-sm) for captions/metadata."}),Number.isFinite(o)&&o>=700&&e.push({kind:"heavy-weight",severity:"error",message:`Heavy font-weight ${o} breaks Tone UI's 400 / 500 / 600 weight charter`,measured:String(o),expected:"400, 500, or 600",suggestion:"Use font-weight 600 (--tone-weight-semibold) for headings/emphasis, never >= 700."}),r.toLowerCase()==="uppercase"&&Number.isFinite(n)&&n>0&&n<=14.5&&Number.isFinite(i)&&i>=.5&&e.push({kind:"micro-uppercase-eyebrow",severity:"error",message:`Micro uppercase tracked eyebrow (${n.toFixed(1)}px, letter-spacing ${i.toFixed(2)}px)`,measured:`${n.toFixed(1)}px uppercase tracking ${i.toFixed(2)}px`,expected:"Normal-case --tone-text-sm (13px) with neutral tracking",suggestion:"Remove uppercase + wide letter-spacing; use .tone-eyebrow or sentence-case --tone-text-sm (13px) font-medium."}),e}function Ae(t){if(!t)return 400;let e=t.trim().toLowerCase();if(e==="normal")return 400;if(e==="bold")return 700;let n=Number.parseFloat(e);return Number.isFinite(n)?n:400}function B(t){if(!t)return 0;let e=t.trim().toLowerCase();if(e==="normal"||e==="auto"||e==="none")return 0;let n=Number.parseFloat(e);return Number.isFinite(n)?n:0}function Oe(t){let e=B(t.borderTopWidth),n=(t.borderTopStyle||"").trim().toLowerCase(),o=S(t.borderTopColor),r=e>0&&n!==""&&n!=="none"&&n!=="hidden"&&(o===null||o.a>.01),i=(t.boxShadow||"").trim().toLowerCase();return r||!!(i&&i!=="none")}function fe(t,e){if(t.classList.contains("tone-card")||t.getAttribute("data-slot")==="card"||t.classList.contains("card")||t.getAttribute("data-card")==="true")return!0;let n=t.tagName.toLowerCase();if(n!=="div"&&n!=="section"&&n!=="article")return!1;let o=B(e.borderTopWidth),r=(e.borderTopStyle||"").trim().toLowerCase(),i=B(e.borderTopLeftRadius),a=B(e.paddingTop),u=S(e.borderTopColor);return o>=1&&r!=="none"&&r!=="hidden"&&(u===null||u.a>.01)&&i>=6&&a>=8}var Le=/\btone-(?:btn|input|textarea|select|switch|checkbox|radio|slider|tabs-trigger|accordion-trigger|segmented-item|menu-item|pagination-item)\b/,Fe=new Set(["#efefef","#f0f0f0","#e5e5e5","#d4d0c8","#c0c0c0"]);function Me(t,e,n){let o=t.tagName.toLowerCase();if(o!=="button"&&o!=="input"&&o!=="select"&&o!=="textarea")return!1;if(o==="input"){let d=(t.getAttribute("type")||"text").toLowerCase();if(d==="hidden"||d==="checkbox"||d==="radio"||d==="range")return!1}let r=t.getAttribute("class")||"";if(Le.test(r)||t.hasAttribute("data-slot")||n&&t.closest(".tone-app")!==null)return!1;let i=B(e.borderTopLeftRadius),a=S(e.backgroundColor),u=a&&a.a>=.9?V(a):"",s=ge(e.fontFamily||""),l=B(e.paddingLeft),c=Math.max(B(e.minHeight),B(e.height));return!!(u&&Fe.has(u)&&i<4||s.banned&&i<4||i<4&&l<8&&c<28)}function Pe(t){let e={bg:S(t.bg),recessed:S(t.recessed),subtle:S(t.subtle),surface:S(t.surface),popover:S(t.popover),elevated:S(t.elevated)};if(!e.bg||!e.recessed||!e.subtle||!e.surface||!e.popover||!e.elevated)return{monotonic:!0,checked:!1};let n=D(e.bg),o=D(e.recessed),r=D(e.subtle),i=D(e.surface),a=D(e.popover),u=D(e.elevated);return{monotonic:n<o&&o<=r&&r<i&&i<a&&a<=u,checked:!0,details:`bg=${V(e.bg)} < recessed=${V(e.recessed)} <= subtle=${V(e.subtle)} < surface=${V(e.surface)} < popover=${V(e.popover)} <= elevated=${V(e.elevated)}`}}var Ve={"TONE-VIS-TOKENS":{errorPenalty:25,warningPenalty:12,cap:25},"TONE-VIS-FONT":{errorPenalty:12,warningPenalty:6,cap:18},"TONE-VIS-CONTRAST":{errorPenalty:8,warningPenalty:4,cap:24},"TONE-VIS-TYPOGRAPHY":{errorPenalty:6,warningPenalty:3,cap:18},"TONE-VIS-NESTED-CARD":{errorPenalty:8,warningPenalty:6,cap:12},"TONE-VIS-RAW-CONTROL":{errorPenalty:6,warningPenalty:5,cap:15},"TONE-VIS-OVERFLOW":{errorPenalty:12,warningPenalty:6,cap:12},"TONE-VIS-DARK-ELEVATION":{errorPenalty:10,warningPenalty:5,cap:16}};function De(t){let e=new Map;for(let o of t){let r=Ve[o.ruleId],i=e.get(o.ruleId)??0,a=o.severity==="error"?r.errorPenalty:r.warningPenalty;e.set(o.ruleId,Math.min(r.cap,i+a))}let n=0;for(let o of e.values())n+=o;return Math.max(0,Math.min(100,Math.round(100-n)))}function We(t){return t>=90?"aligned":t>=70?"polish":"off-system"}var _e=new Set(["script","style","noscript","template","meta","link","head","title","svg","path","circle","rect","line","polygon","polyline","defs","symbol","option","optgroup"]);function Be(t){return t.hasAttribute(oe)||t.closest(`[${oe}]`)!==null}function He(t){let e=t.tagName.toLowerCase();if(t.id)return`${e}#${t.id}`;let n=Array.from(t.classList).slice(0,2);if(n.length>0)return`${e}.${n.join(".")}`;let o=t.getAttribute("data-slot");return o?`${e}[data-slot="${o}"]`:e}function ze(t){let e="";for(let n=0;n<t.childNodes.length;n+=1){let o=t.childNodes[n];if(o&&o.nodeType===3){let r=(o.textContent||"").trim();r&&(e+=(e?" ":"")+r)}}return e}function Ue(t,e,n){if(t.hasAttribute("hidden")||t.getAttribute("aria-hidden")==="true"||e.display==="none"||e.visibility==="hidden"||e.visibility==="collapse")return!0;let o=Number.parseFloat(e.opacity||"1");if(Number.isFinite(o)&&o<=.01)return!0;if(!n&&typeof t.getBoundingClientRect=="function"){let r=t.getBoundingClientRect();if(r.width<=1&&r.height<=1)return!0}return!1}function he(t){return t.hasAttribute("disabled")||t.getAttribute("aria-disabled")==="true"||t.getAttribute("data-disabled")==="true"}function xe(t){return t?t.classList.contains("dark")||t.getAttribute("data-theme")==="dark"||t.getAttribute("data-tone-mode")==="dark"||t.getAttribute("data-tn-mode")==="dark":!1}function Ke(t,e){let n=t.documentElement,o=t.body;if(xe(n)||xe(o))return!0;let r=S(e.getComputedStyle(n).backgroundColor);if(r&&r.a>=.9&&D(r)<.15)return!0;if(o){let i=S(e.getComputedStyle(o).backgroundColor);if(i&&i.a>=.9&&D(i)<.15)return!0}return!1}function je(t,e,n){let o=[],r=t;for(;r;){let a=S(e.getComputedStyle(r).backgroundColor);if(a&&a.a>0&&(o.push(a),a.a>=.999))break;r=r.parentElement}let i={...n,a:1};for(let a=o.length-1;a>=0;a-=1)i=we(o[a],i);return i}function Ge(t,e){let n=1,o=t;for(;o;){let r=Number.parseFloat(e.getComputedStyle(o).opacity||"1");Number.isFinite(r)&&(n*=q(r)),o=o.parentElement}return n}function Ye(t={}){let e=t.doc??document,n=t.win??e.defaultView??window,o=t.maxElements??1200,r=t.includeZeroSizeElements??!1,i=n.getComputedStyle(e.documentElement),a=Ke(e,n),u=[],s=0,l=v=>{s+=1,u.push({id:`ti-${s}`,...v})},c=i.getPropertyValue("--tone-bg").trim(),d=i.getPropertyValue("--tone-bg-surface").trim(),b=i.getPropertyValue("--tone-ink").trim(),y=[];c||y.push("--tone-bg"),d||y.push("--tone-bg-surface"),b||y.push("--tone-ink");let T=y.length===0;T||l({ruleId:"TONE-VIS-TOKENS",severity:"error",message:`Tone UI CSS tokens missing on :root (${y.join(", ")})`,measured:`${3-y.length}/3 core tokens resolved`,expected:"--tone-bg, --tone-bg-surface, --tone-ink resolved on :root",suggestion:"Load /packs/tone/tone.css (or tokens.css) and wrap the app container in class='tone-app'.",selector:":root"});let x=S(c)??(a?{r:17,g:17,b:16,a:1}:{r:247,g:247,b:245,a:1}),E=n.innerWidth||e.documentElement.clientWidth||0,G=n.innerHeight||e.documentElement.clientHeight||0,z=e.documentElement.scrollWidth||0;if(E>0&&z>E+1&&l({ruleId:"TONE-VIS-OVERFLOW",severity:"error",message:`Horizontal viewport overflow detected (${z}px > ${E}px)`,measured:`scrollWidth=${z}px`,expected:`scrollWidth <= ${E}px`,suggestion:"Add min-w-0 on flex/grid children, overflow-x: clip on wide bands, or responsive wrapping.",selector:"html"}),a){let v=Pe({bg:c,recessed:i.getPropertyValue("--tone-bg-recessed").trim(),subtle:i.getPropertyValue("--tone-bg-subtle").trim(),surface:d,popover:i.getPropertyValue("--tone-bg-popover").trim(),elevated:i.getPropertyValue("--tone-bg-elevated").trim()});v.checked&&!v.monotonic&&l({ruleId:"TONE-VIS-DARK-ELEVATION",severity:"error",message:"Dark-mode surface elevation ladder is non-monotonic",measured:v.details,expected:"L(bg) < L(recessed) <= L(subtle) < L(surface) < L(popover) <= L(elevated)",suggestion:"Restore official Tone UI dark tokens from /packs/tone/tokens.css.",selector:":root.dark"})}let R=e.body,$="";if(R){$=n.getComputedStyle(R).fontFamily||"";let m=ge($);m.banned&&l({ruleId:"TONE-VIS-FONT",severity:"error",message:`Root body falls back to off-system font "${m.matchedBanned}"`,measured:$,expected:"var(--tone-font-sans) (Inter / Instrument Sans + CJK sans)",suggestion:"Set font-family: var(--tone-font-sans) or wrap content in .tone-app with tone.css.",selector:"body",element:R})}let A=R?Array.from(R.querySelectorAll("*")):[],U=Math.min(A.length,o),F=new Set,W=new Set;for(let v=0;v<U;v+=1){let m=A[v];if(Be(m))continue;let w=m.tagName.toLowerCase();if(_e.has(w))continue;let f=n.getComputedStyle(m);if(Ue(m,f,r))continue;let N=He(m);if(fe(m,f)){W.add(m);let p=m.parentElement,k=!1;for(;p&&p!==R;){if(W.has(p)||fe(p,n.getComputedStyle(p))){k=!0;break}p=p.parentElement}k&&Oe(f)&&l({ruleId:"TONE-VIS-NESTED-CARD",severity:"warning",message:"Nested border-in-border card creates wireframe clutter",measured:`border=${f.borderTopWidth} ${f.borderTopStyle}, shadow=${f.boxShadow||"none"}`,expected:"Borderless recessed --tone-bg-subtle with box-shadow: none and concentric radius",suggestion:"Load Tone auto-floor.css (included in tone.css) or demote inner card to border-0 bg-[var(--tone-bg-subtle)].",selector:N,element:m})}if((w==="button"||w==="input"||w==="select"||w==="textarea")&&!he(m)&&Me(m,f,T)&&l({ruleId:"TONE-VIS-RAW-CONTROL",severity:"warning",message:`Unstyled or off-system native <${w}> control`,measured:`radius=${f.borderTopLeftRadius||"0px"}, bg=${f.backgroundColor||"default"}`,expected:"Tone UI control recipe (.tone-btn / .tone-input) or .tone-app semantic floor",suggestion:`Wrap the app in .tone-app with tone.css or apply .tone-${w==="button"?"btn":"input"}.`,selector:N,element:m}),a&&m.closest('[data-tone-mode="light"], [data-theme="light"]')===null){let p=f.backdropFilter||"";if(p&&p!=="none"&&/brightness\(1\.[0-9]/.test(p)&&l({ruleId:"TONE-VIS-DARK-ELEVATION",severity:"warning",message:`Dark-mode backdrop-filter uses brightness lift (${p})`,measured:p,expected:"brightness(<= 1.0) or none in dark mode",suggestion:"Use var(--tone-glass-brightness) which stays <= 1.0 in dark mode.",selector:N,element:m}),w==="div"||w==="section"||w==="article"||w==="main"||w==="aside"){let k=S(f.backgroundColor);k&&k.a>=.9&&D(k)>.85&&l({ruleId:"TONE-VIS-DARK-ELEVATION",severity:"error",message:`Unmigrated glaring light surface (${V(k)}) inside dark mode`,measured:V(k),expected:"var(--tone-bg-surface) / var(--tone-bg-card) in dark mode",suggestion:"Replace hardcoded bg-white / #ffffff with bg-[var(--tone-bg-surface)].",selector:N,element:m})}}let Z=ze(m);if(!Z)continue;let Y=f.fontFamily||"";if(Y&&Y!==$&&w!=="code"&&w!=="pre"&&w!=="kbd"){let p=ge(Y);p.banned&&!F.has(`${N}|${p.primaryFamily}`)&&(F.add(`${N}|${p.primaryFamily}`),l({ruleId:"TONE-VIS-FONT",severity:"error",message:`Off-system font "${p.matchedBanned}" on <${w}>`,measured:Y,expected:"var(--tone-font-sans) or var(--tone-font-display)",suggestion:"Remove serif/Arial/SimSun font declarations and inherit --tone-font-sans.",selector:N,element:m}))}let J=B(f.fontSize),Q=Ae(f.fontWeight),X=B(f.letterSpacing),ee=$e({fontSizePx:J,fontWeight:Q,textTransform:f.textTransform||"none",letterSpacingPx:X});for(let p of ee)l({ruleId:"TONE-VIS-TYPOGRAPHY",severity:p.severity,message:p.message,measured:p.measured,expected:p.expected,suggestion:p.suggestion,selector:N,element:m});if(!he(m)){let p=S(f.color);if(p){let k=je(m,n,x),g=Ge(m,n),P=we({...p,a:p.a*g},k),I=Ie(P,k),C=Se(J,Q)?3:4.5;I<C&&l({ruleId:"TONE-VIS-CONTRAST",severity:"error",message:`Insufficient WCAG contrast ${I.toFixed(2)}:1 on "${Z.slice(0,28)}"`,measured:`${I.toFixed(2)}:1 (${V(P)} on ${V(k)})`,expected:`>= ${C.toFixed(1)}:1`,suggestion:"Use calibrated --tone-ink / --tone-ink-secondary / --tone-ink-muted tokens without stacking opacity-*.",selector:N,element:m})}}}let M=De(u),_=u.filter(v=>v.severity==="error").length,K=u.filter(v=>v.severity==="warning").length;return{version:ve,timestamp:new Date().toISOString(),url:n.location?.href??"",title:e.title||"",mode:a?"dark":"light",viewport:{width:E,height:G},score:M,grade:We(M),errorCount:_,warningCount:K,tokens:{bg:c,surface:d,ink:b,resolved:T,missing:y},issues:u}}function ye(t){let e=t.grade==="aligned"?"Aligned":t.grade==="polish"?"Needs Polish":"Off-System",n=["# Tone UI Visual Inspector Report","",`- **Alignment Score**: **${t.score}/100** (${e})`,`- **Issues**: ${t.errorCount} error(s), ${t.warningCount} warning(s)`,`- **Mode / Viewport**: \`${t.mode}\` \xB7 ${t.viewport.width}\xD7${t.viewport.height}`,...t.url?[`- **URL**: ${t.url}`]:[],`- **Core Tokens**: ${t.tokens.resolved?`Resolved (\`--tone-bg: ${t.tokens.bg}\`, \`--tone-bg-surface: ${t.tokens.surface}\`, \`--tone-ink: ${t.tokens.ink}\`)`:`Missing (${t.tokens.missing.map(r=>`\`${r}\``).join(", ")})`}`,""];if(t.issues.length===0)return n.push("Zero visual alignment issues detected. Page conforms to Tone UI v12.0."),n.join(`
`);n.push("## Findings & Actionable Fixes","");let o=new Map;for(let r of t.issues){let i=o.get(r.ruleId)??[];i.push(r),o.set(r.ruleId,i)}for(let[r,i]of o.entries()){n.push(`### ${r} (${i.length})`);for(let a of i.slice(0,12)){let u=a.severity==="error"?"ERROR":"WARN",s=a.measured&&a.expected?` \u2014 measured \`${a.measured}\`, expected \`${a.expected}\``:"";n.push(`- **[${u}]** \`${a.selector}\`: ${a.message}${s}`),n.push(`  - Fix: ${a.suggestion}`)}i.length>12&&n.push(`- _...and ${i.length-12} more ${r} finding(s)._`),n.push("")}return n.join(`
`).trimEnd()}var qe=`
:host {
  all: initial;
  position: fixed;
  inset: 0;
  z-index: 2147483646;
  pointer-events: none;
  font-family: "Tone Sans", "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;
  font-size: 13px;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}

*, *::before, *::after {
  box-sizing: border-box;
}

.ti-root {
  --ti-bg: #ffffff;
  --ti-bg-subtle: #f2f2ef;
  --ti-ink: #1a1a17;
  --ti-ink-secondary: #383733;
  --ti-ink-muted: #504f4a;
  --ti-border: #e6e6e1;
  --ti-border-strong: #d2d1cb;
  --ti-hover: rgba(26, 26, 23, 0.055);
  --ti-primary: #1a1a17;
  --ti-on-primary: #fdfdfc;
  --ti-danger: #ce2d32;
  --ti-danger-soft: rgba(206, 45, 50, 0.08);
  --ti-warning: #b37400;
  --ti-warning-border: #d99b18;
  --ti-warning-soft: rgba(217, 155, 24, 0.09);
  --ti-success: #1a7e64;
  --ti-shadow: 0 12px 32px -8px rgba(26, 26, 23, 0.16), 0 2px 6px -1px rgba(26, 26, 23, 0.07);
  --ti-focus: 0 0 0 2px var(--ti-bg), 0 0 0 4px var(--ti-ink);
}

.ti-root[data-mode="dark"] {
  --ti-bg: #1b1b19;
  --ti-bg-subtle: #242421;
  --ti-ink: #f4f4f1;
  --ti-ink-secondary: #cfcfc9;
  --ti-ink-muted: #a1a09a;
  --ti-border: #2e2d2a;
  --ti-border-strong: #494844;
  --ti-hover: rgba(255, 255, 255, 0.07);
  --ti-primary: #f4f4f1;
  --ti-on-primary: #111110;
  --ti-danger: #f25c61;
  --ti-danger-soft: rgba(242, 92, 97, 0.13);
  --ti-warning: #ffc53d;
  --ti-warning-border: #ffc53d;
  --ti-warning-soft: rgba(255, 197, 61, 0.12);
  --ti-success: #3dd68c;
  --ti-shadow: 0 16px 38px -8px rgba(0, 0, 0, 0.55), 0 2px 8px -2px rgba(0, 0, 0, 0.35);
}

.ti-overlays {
  position: fixed;
  inset: 0;
  pointer-events: none;
}

.ti-overlays[hidden] {
  display: none;
}

.ti-box {
  position: fixed;
  border-radius: 6px;
  pointer-events: none;
  border: 1.5px solid var(--ti-danger);
  background: var(--ti-danger-soft);
}

.ti-box[data-severity="warning"] {
  border-color: var(--ti-warning-border);
  background: var(--ti-warning-soft);
}

.ti-box[data-pulse="true"] {
  outline: 3px solid var(--ti-ink);
  outline-offset: 2px;
}

.ti-tag {
  position: absolute;
  top: -1px;
  left: -1px;
  transform: translateY(-100%);
  padding: 1px 6px;
  border-radius: 4px 4px 4px 0;
  background: var(--ti-danger);
  color: #ffffff;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.3;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.ti-box[data-severity="warning"] .ti-tag {
  background: var(--ti-warning-border);
  color: #1a1a17;
}

.ti-dock {
  position: fixed;
  right: 16px;
  bottom: 16px;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  pointer-events: auto;
  max-width: calc(100vw - 32px);
}

.ti-panel {
  width: min(420px, calc(100vw - 32px));
  max-height: min(52vh, 420px);
  display: flex;
  flex-direction: column;
  background: var(--ti-bg);
  color: var(--ti-ink);
  border: 1px solid var(--ti-border-strong);
  border-radius: 16px;
  box-shadow: var(--ti-shadow);
  overflow: hidden;
}

.ti-panel[hidden] {
  display: none;
}

.ti-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--ti-border);
  background: var(--ti-bg-subtle);
  font-size: 13px;
  font-weight: 600;
}

.ti-list {
  overflow-y: auto;
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.ti-item {
  width: 100%;
  text-align: left;
  border: 1px solid transparent;
  border-radius: 10px;
  background: transparent;
  color: var(--ti-ink);
  padding: 8px 10px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-family: inherit;
  font-size: 12px;
  transition: background-color 110ms ease-out, border-color 110ms ease-out;
}

.ti-item:hover {
  background: var(--ti-hover);
  border-color: var(--ti-border);
}

.ti-item:focus-visible {
  outline: none;
  box-shadow: var(--ti-focus);
}

.ti-item-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.ti-rule {
  font-weight: 600;
  color: var(--ti-danger);
  font-variant-numeric: tabular-nums;
}

.ti-item[data-severity="warning"] .ti-rule {
  color: var(--ti-warning);
}

.ti-selector {
  color: var(--ti-ink-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ti-msg {
  color: var(--ti-ink);
  font-size: 12px;
  font-weight: 500;
}

.ti-fix {
  color: var(--ti-ink-muted);
  font-size: 12px;
  font-weight: 400;
}

.ti-pill {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 6px 8px 6px 12px;
  background: var(--ti-bg);
  color: var(--ti-ink);
  border: 1px solid var(--ti-border-strong);
  border-radius: 9999px;
  box-shadow: var(--ti-shadow);
}

.ti-score {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  padding-right: 4px;
}

.ti-dot {
  width: 8px;
  height: 8px;
  border-radius: 9999px;
  background: var(--ti-success);
  flex-shrink: 0;
}

.ti-dot[data-grade="polish"] {
  background: var(--ti-warning-border);
}

.ti-dot[data-grade="off-system"] {
  background: var(--ti-danger);
}

.ti-counts {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 500;
  color: var(--ti-ink-muted);
  font-variant-numeric: tabular-nums;
  padding-right: 4px;
}

.ti-count-err {
  color: var(--ti-danger);
}

.ti-count-warn {
  color: var(--ti-warning);
}

.ti-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 28px;
  padding: 0 10px;
  border: 1px solid var(--ti-border);
  border-radius: 9999px;
  background: transparent;
  color: var(--ti-ink-secondary);
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 110ms ease-out, border-color 110ms ease-out, color 110ms ease-out;
}

.ti-btn:hover {
  background: var(--ti-hover);
  border-color: var(--ti-border-strong);
  color: var(--ti-ink);
}

.ti-btn[data-active="true"] {
  background: var(--ti-primary);
  border-color: transparent;
  color: var(--ti-on-primary);
}

.ti-btn:focus-visible {
  outline: none;
  box-shadow: var(--ti-focus);
}

.ti-btn-icon {
  width: 28px;
  padding: 0;
}
`;async function Ze(t,e){try{if(typeof navigator<"u"&&navigator.clipboard?.writeText)return await navigator.clipboard.writeText(t),!0}catch{}try{let n=e.createElement("textarea");n.value=t,n.setAttribute("readonly","true"),n.style.position="fixed",n.style.top="-9999px",n.style.left="-9999px",e.body?.appendChild(n),n.select();let o=typeof e.execCommand=="function"?e.execCommand("copy"):!1;return n.remove(),o}catch{return!1}}function Ce(t={}){let e=t.doc??document,n=t.win??e.defaultView??window,o=n.__toneInspector;o&&typeof o.destroy=="function"&&o.destroy(),e.querySelectorAll(`[${oe}]`).forEach(g=>g.remove());let r=e.createElement("div");r.setAttribute(oe,"true");let i=r.attachShadow({mode:"open"}),a=e.createElement("style");a.textContent=qe,i.appendChild(a);let u=e.createElement("div");u.className="ti-root",i.appendChild(u);let s=e.createElement("div");s.className="ti-overlays",u.appendChild(s);let l=e.createElement("div");l.className="ti-dock",u.appendChild(l);let c=e.createElement("div");c.className="ti-panel",c.hidden=!0,l.appendChild(c);let d=e.createElement("div");d.className="ti-panel-head",c.appendChild(d);let b=e.createElement("span");b.textContent="Tone Visual Inspector",d.appendChild(b);let y=e.createElement("span");y.style.fontWeight="400",y.style.opacity="0.75",d.appendChild(y);let T=e.createElement("div");T.className="ti-list",c.appendChild(T);let x=e.createElement("div");x.className="ti-pill",x.setAttribute("role","region"),x.setAttribute("aria-label","Tone UI Visual Inspector"),l.appendChild(x);let E=e.createElement("span");E.className="ti-score";let G=e.createElement("span");G.className="ti-dot";let z=e.createElement("span");E.appendChild(G),E.appendChild(z),x.appendChild(E);let R=e.createElement("span");R.className="ti-counts",x.appendChild(R);let $=e.createElement("button");$.type="button",$.className="ti-btn",$.textContent="Issues",x.appendChild($);let A=e.createElement("button");A.type="button",A.className="ti-btn",A.textContent="Highlights",x.appendChild(A);let U=e.createElement("button");U.type="button",U.className="ti-btn",U.textContent="Re-scan",x.appendChild(U);let F=e.createElement("button");F.type="button",F.className="ti-btn",F.textContent="Copy Report",x.appendChild(F);let W=e.createElement("button");W.type="button",W.className="ti-btn ti-btn-icon",W.setAttribute("aria-label","Close Tone Inspector"),W.textContent="\xD7",x.appendChild(W);let M=!0,_=null,K=0,v=new Map,m=()=>{if(s.innerHTML="",v=new Map,!M||!_){s.hidden=!0;return}s.hidden=!1;let g=n.innerWidth||e.documentElement.clientWidth||0,P=n.innerHeight||e.documentElement.clientHeight||0;for(let I of _.issues){if(!I.element||typeof I.element.getBoundingClientRect!="function")continue;let C=I.element.getBoundingClientRect();if(C.width<=0||C.height<=0||g>0&&P>0&&(C.bottom<0||C.top>P||C.right<0||C.left>g))continue;let h=e.createElement("div");h.className="ti-box",h.setAttribute("data-severity",I.severity),h.style.left=`${Math.round(C.left)}px`,h.style.top=`${Math.round(C.top)}px`,h.style.width=`${Math.max(4,Math.round(C.width))}px`,h.style.height=`${Math.max(4,Math.round(C.height))}px`;let O=e.createElement("span");O.className="ti-tag",O.textContent=I.ruleId.replace("TONE-VIS-",""),h.appendChild(O),s.appendChild(h),v.set(I.id,h)}},w=g=>{u.setAttribute("data-mode",g.mode),G.setAttribute("data-grade",g.grade),z.textContent=`Tone ${g.score}/100`,y.textContent=`${g.mode} \xB7 ${g.viewport.width}\xD7${g.viewport.height}`,R.innerHTML="";let P=e.createElement("span");P.className=g.errorCount>0?"ti-count-err":"",P.textContent=`${g.errorCount}E`;let I=e.createElement("span");I.textContent="\xB7";let C=e.createElement("span");if(C.className=g.warningCount>0?"ti-count-warn":"",C.textContent=`${g.warningCount}W`,R.appendChild(P),R.appendChild(I),R.appendChild(C),A.setAttribute("data-active",M?"true":"false"),$.setAttribute("data-active",c.hidden?"false":"true"),T.innerHTML="",g.issues.length===0){let h=e.createElement("div");h.className="ti-item",h.textContent="All Tone UI visual invariants passed.",T.appendChild(h)}else for(let h of g.issues){let O=e.createElement("button");O.type="button",O.className="ti-item",O.setAttribute("data-severity",h.severity);let te=e.createElement("div");te.className="ti-item-top";let re=e.createElement("span");re.className="ti-rule",re.textContent=h.ruleId;let ie=e.createElement("span");ie.className="ti-selector",ie.textContent=h.selector,te.appendChild(re),te.appendChild(ie);let se=e.createElement("div");se.className="ti-msg",se.textContent=h.message;let ae=e.createElement("div");ae.className="ti-fix",ae.textContent=h.suggestion,O.appendChild(te),O.appendChild(se),O.appendChild(ae),O.addEventListener("click",()=>{h.element&&typeof h.element.scrollIntoView=="function"&&h.element.scrollIntoView({behavior:"smooth",block:"center"}),M=!0,A.setAttribute("data-active","true"),m();let le=v.get(h.id);le&&(le.setAttribute("data-pulse","true"),n.setTimeout(()=>le.removeAttribute("data-pulse"),900))}),T.appendChild(O)}m()},f=()=>(_=Ye({...t,doc:e,win:n}),w(_),_),N=()=>{!M||K!==0||(K=n.requestAnimationFrame(()=>{K=0,m()}))},Z=g=>(M=g??!M,A.setAttribute("data-active",M?"true":"false"),m(),M),Y=async()=>{let g=_??f(),P=ye(g),I=await Ze(P,e);return F.textContent=I?"Copied":"Copy Failed",n.setTimeout(()=>{F.textContent="Copy Report"},1800),I},J=()=>{c.hidden=!c.hidden,$.setAttribute("data-active",c.hidden?"false":"true")},Q=()=>{Z()},X=()=>{f()},ee=()=>{Y()},p=()=>{K!==0&&(n.cancelAnimationFrame(K),K=0),n.removeEventListener("scroll",N,!0),n.removeEventListener("resize",N),$.removeEventListener("click",J),A.removeEventListener("click",Q),U.removeEventListener("click",X),F.removeEventListener("click",ee),W.removeEventListener("click",p),r.remove();let g=n;g.__toneInspector===k&&delete g.__toneInspector};$.addEventListener("click",J),A.addEventListener("click",Q),U.addEventListener("click",X),F.addEventListener("click",ee),W.addEventListener("click",p),n.addEventListener("scroll",N,!0),n.addEventListener("resize",N),(e.documentElement||e.body)?.appendChild(r);let k={version:ve,scan:f,report:()=>_??f(),toggleHighlights:Z,formatMarkdown:g=>ye(g??_??f()),copyReport:Y,destroy:p};return n.__toneInspector=k,f(),k}if(typeof window<"u"&&typeof document<"u"){let t=()=>Ce();document.readyState==="loading"?document.addEventListener("DOMContentLoaded",t,{once:!0}):t()}})();
