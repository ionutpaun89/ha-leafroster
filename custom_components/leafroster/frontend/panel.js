var Me=globalThis,Ae=Me.ShadowRoot&&(Me.ShadyCSS===void 0||Me.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,Ee=Symbol(),_t=new WeakMap,xe=class{constructor(a,e,t){if(this._$cssResult$=!0,t!==Ee)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=a,this.t=e}get styleSheet(){let a=this.o,e=this.t;if(Ae&&a===void 0){let t=e!==void 0&&e.length===1;t&&(a=_t.get(e)),a===void 0&&((this.o=a=new CSSStyleSheet).replaceSync(this.cssText),t&&_t.set(e,a))}return a}toString(){return this.cssText}},Dt=s=>new xe(typeof s=="string"?s:s+"",void 0,Ee),N=(s,...a)=>{let e=s.length===1?s[0]:a.reduce((t,r,o)=>t+(i=>{if(i._$cssResult$===!0)return i.cssText;if(typeof i=="number")return i;throw Error("Value passed to 'css' function must be a 'css' function result: "+i+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(r)+s[o+1],s[0]);return new xe(e,s,Ee)},Bt=(s,a)=>{if(Ae)s.adoptedStyleSheets=a.map(e=>e instanceof CSSStyleSheet?e:e.styleSheet);else for(let e of a){let t=document.createElement("style"),r=Me.litNonce;r!==void 0&&t.setAttribute("nonce",r),t.textContent=e.cssText,s.appendChild(t)}},qe=Ae?s=>s:s=>s instanceof CSSStyleSheet?(a=>{let e="";for(let t of a.cssRules)e+=t.cssText;return Dt(e)})(s):s;var{is:ca,defineProperty:xa,getOwnPropertyDescriptor:ga,getOwnPropertyNames:va,getOwnPropertySymbols:ya,getPrototypeOf:ba}=Object,Pe=globalThis,Ft=Pe.trustedTypes,wa=Ft?Ft.emptyScript:"",Ca=Pe.reactiveElementPolyfillSupport,ge=(s,a)=>s,Oe={toAttribute(s,a){switch(a){case Boolean:s=s?wa:null;break;case Object:case Array:s=s==null?s:JSON.stringify(s)}return s},fromAttribute(s,a){let e=s;switch(a){case Boolean:e=s!==null;break;case Number:e=s===null?null:Number(s);break;case Object:case Array:try{e=JSON.parse(s)}catch{e=null}}return e}},Rt=(s,a)=>!ca(s,a),Lt={attribute:!0,type:String,converter:Oe,reflect:!1,useDefault:!1,hasChanged:Rt};Symbol.metadata??=Symbol("metadata"),Pe.litPropertyMetadata??=new WeakMap;var Z=class extends HTMLElement{static addInitializer(a){this._$Ei(),(this.l??=[]).push(a)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(a,e=Lt){if(e.state&&(e.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(a)&&((e=Object.create(e)).wrapped=!0),this.elementProperties.set(a,e),!e.noAccessor){let t=Symbol(),r=this.getPropertyDescriptor(a,t,e);r!==void 0&&xa(this.prototype,a,r)}}static getPropertyDescriptor(a,e,t){let{get:r,set:o}=ga(this.prototype,a)??{get(){return this[e]},set(i){this[e]=i}};return{get:r,set(i){let l=r?.call(this);o?.call(this,i),this.requestUpdate(a,l,t)},configurable:!0,enumerable:!0}}static getPropertyOptions(a){return this.elementProperties.get(a)??Lt}static _$Ei(){if(this.hasOwnProperty(ge("elementProperties")))return;let a=ba(this);a.finalize(),a.l!==void 0&&(this.l=[...a.l]),this.elementProperties=new Map(a.elementProperties)}static finalize(){if(this.hasOwnProperty(ge("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(ge("properties"))){let e=this.properties,t=[...va(e),...ya(e)];for(let r of t)this.createProperty(r,e[r])}let a=this[Symbol.metadata];if(a!==null){let e=litPropertyMetadata.get(a);if(e!==void 0)for(let[t,r]of e)this.elementProperties.set(t,r)}this._$Eh=new Map;for(let[e,t]of this.elementProperties){let r=this._$Eu(e,t);r!==void 0&&this._$Eh.set(r,e)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(a){let e=[];if(Array.isArray(a)){let t=new Set(a.flat(1/0).reverse());for(let r of t)e.unshift(qe(r))}else a!==void 0&&e.push(qe(a));return e}static _$Eu(a,e){let t=e.attribute;return t===!1?void 0:typeof t=="string"?t:typeof a=="string"?a.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(a=>this.enableUpdating=a),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(a=>a(this))}addController(a){(this._$EO??=new Set).add(a),this.renderRoot!==void 0&&this.isConnected&&a.hostConnected?.()}removeController(a){this._$EO?.delete(a)}_$E_(){let a=new Map,e=this.constructor.elementProperties;for(let t of e.keys())this.hasOwnProperty(t)&&(a.set(t,this[t]),delete this[t]);a.size>0&&(this._$Ep=a)}createRenderRoot(){let a=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Bt(a,this.constructor.elementStyles),a}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(a=>a.hostConnected?.())}enableUpdating(a){}disconnectedCallback(){this._$EO?.forEach(a=>a.hostDisconnected?.())}attributeChangedCallback(a,e,t){this._$AK(a,t)}_$ET(a,e){let t=this.constructor.elementProperties.get(a),r=this.constructor._$Eu(a,t);if(r!==void 0&&t.reflect===!0){let o=(t.converter?.toAttribute!==void 0?t.converter:Oe).toAttribute(e,t.type);this._$Em=a,o==null?this.removeAttribute(r):this.setAttribute(r,o),this._$Em=null}}_$AK(a,e){let t=this.constructor,r=t._$Eh.get(a);if(r!==void 0&&this._$Em!==r){let o=t.getPropertyOptions(r),i=typeof o.converter=="function"?{fromAttribute:o.converter}:o.converter?.fromAttribute!==void 0?o.converter:Oe;this._$Em=r;let l=i.fromAttribute(e,o.type);this[r]=l??this._$Ej?.get(r)??l,this._$Em=null}}requestUpdate(a,e,t,r=!1,o){if(a!==void 0){let i=this.constructor;if(r===!1&&(o=this[a]),t??=i.getPropertyOptions(a),!((t.hasChanged??Rt)(o,e)||t.useDefault&&t.reflect&&o===this._$Ej?.get(a)&&!this.hasAttribute(i._$Eu(a,t))))return;this.C(a,e,t)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(a,e,{useDefault:t,reflect:r,wrapped:o},i){t&&!(this._$Ej??=new Map).has(a)&&(this._$Ej.set(a,i??e??this[a]),o!==!0||i!==void 0)||(this._$AL.has(a)||(this.hasUpdated||t||(e=void 0),this._$AL.set(a,e)),r===!0&&this._$Em!==a&&(this._$Eq??=new Set).add(a))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(e){Promise.reject(e)}let a=this.scheduleUpdate();return a!=null&&await a,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[r,o]of this._$Ep)this[r]=o;this._$Ep=void 0}let t=this.constructor.elementProperties;if(t.size>0)for(let[r,o]of t){let{wrapped:i}=o,l=this[r];i!==!0||this._$AL.has(r)||l===void 0||this.C(r,void 0,o,l)}}let a=!1,e=this._$AL;try{a=this.shouldUpdate(e),a?(this.willUpdate(e),this._$EO?.forEach(t=>t.hostUpdate?.()),this.update(e)):this._$EM()}catch(t){throw a=!1,this._$EM(),t}a&&this._$AE(e)}willUpdate(a){}_$AE(a){this._$EO?.forEach(e=>e.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(a)),this.updated(a)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(a){return!0}update(a){this._$Eq&&=this._$Eq.forEach(e=>this._$ET(e,this[e])),this._$EM()}updated(a){}firstUpdated(a){}};Z.elementStyles=[],Z.shadowRootOptions={mode:"open"},Z[ge("elementProperties")]=new Map,Z[ge("finalized")]=new Map,Ca?.({ReactiveElement:Z}),(Pe.reactiveElementVersions??=[]).push("2.1.2");var je=globalThis,zt=s=>s,_e=je.trustedTypes,Tt=_e?_e.createPolicy("lit-html",{createHTML:s=>s}):void 0,Qt="$lit$",J=`lit$${Math.random().toFixed(9).slice(2)}$`,It="?"+J,$a=`<${It}>`,re=document,ye=()=>re.createComment(""),be=s=>s===null||typeof s!="object"&&typeof s!="function",Ve=Array.isArray,Sa=s=>Ve(s)||typeof s?.[Symbol.iterator]=="function",He=`[ 	
\f\r]`,ve=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Ut=/-->/g,Et=/>/g,te=RegExp(`>|${He}(?:([^\\s"'>=/]+)(${He}*=${He}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),qt=/'/g,Ot=/"/g,Nt=/^(?:script|style|textarea|title)$/i,Ze=s=>(a,...e)=>({_$litType$:s,strings:a,values:e}),u=Ze(1),rr=Ze(2),or=Ze(3),oe=Symbol.for("lit-noChange"),c=Symbol.for("lit-nothing"),Ht=new WeakMap,ae=re.createTreeWalker(re,129);function Wt(s,a){if(!Ve(s)||!s.hasOwnProperty("raw"))throw Error("invalid template strings array");return Tt!==void 0?Tt.createHTML(a):a}var ka=(s,a)=>{let e=s.length-1,t=[],r,o=a===2?"<svg>":a===3?"<math>":"",i=ve;for(let l=0;l<e;l++){let f=s[l],n,d,p=-1,h=0;for(;h<f.length&&(i.lastIndex=h,d=i.exec(f),d!==null);)h=i.lastIndex,i===ve?d[1]==="!--"?i=Ut:d[1]!==void 0?i=Et:d[2]!==void 0?(Nt.test(d[2])&&(r=RegExp("</"+d[2],"g")),i=te):d[3]!==void 0&&(i=te):i===te?d[0]===">"?(i=r??ve,p=-1):d[1]===void 0?p=-2:(p=i.lastIndex-d[2].length,n=d[1],i=d[3]===void 0?te:d[3]==='"'?Ot:qt):i===Ot||i===qt?i=te:i===Ut||i===Et?i=ve:(i=te,r=void 0);let m=i===te&&s[l+1].startsWith("/>")?" ":"";o+=i===ve?f+$a:p>=0?(t.push(n),f.slice(0,p)+Qt+f.slice(p)+J+m):f+J+(p===-2?l:m)}return[Wt(s,o+(s[e]||"<?>")+(a===2?"</svg>":a===3?"</math>":"")),t]},we=class s{constructor({strings:a,_$litType$:e},t){let r;this.parts=[];let o=0,i=0,l=a.length-1,f=this.parts,[n,d]=ka(a,e);if(this.el=s.createElement(n,t),ae.currentNode=this.el.content,e===2||e===3){let p=this.el.content.firstChild;p.replaceWith(...p.childNodes)}for(;(r=ae.nextNode())!==null&&f.length<l;){if(r.nodeType===1){if(r.hasAttributes())for(let p of r.getAttributeNames())if(p.endsWith(Qt)){let h=d[i++],m=r.getAttribute(p).split(J),x=/([.?@])?(.*)/.exec(h);f.push({type:1,index:o,name:x[2],strings:m,ctor:x[1]==="."?Ie:x[1]==="?"?Ne:x[1]==="@"?We:fe}),r.removeAttribute(p)}else p.startsWith(J)&&(f.push({type:6,index:o}),r.removeAttribute(p));if(Nt.test(r.tagName)){let p=r.textContent.split(J),h=p.length-1;if(h>0){r.textContent=_e?_e.emptyScript:"";for(let m=0;m<h;m++)r.append(p[m],ye()),ae.nextNode(),f.push({type:2,index:++o});r.append(p[h],ye())}}}else if(r.nodeType===8)if(r.data===It)f.push({type:2,index:o});else{let p=-1;for(;(p=r.data.indexOf(J,p+1))!==-1;)f.push({type:7,index:o}),p+=J.length-1}o++}}static createElement(a,e){let t=re.createElement("template");return t.innerHTML=a,t}};function ne(s,a,e=s,t){if(a===oe)return a;let r=t!==void 0?e._$Co?.[t]:e._$Cl,o=be(a)?void 0:a._$litDirective$;return r?.constructor!==o&&(r?._$AO?.(!1),o===void 0?r=void 0:(r=new o(s),r._$AT(s,e,t)),t!==void 0?(e._$Co??=[])[t]=r:e._$Cl=r),r!==void 0&&(a=ne(s,r._$AS(s,a.values),r,t)),a}var Qe=class{constructor(a,e){this._$AV=[],this._$AN=void 0,this._$AD=a,this._$AM=e}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(a){let{el:{content:e},parts:t}=this._$AD,r=(a?.creationScope??re).importNode(e,!0);ae.currentNode=r;let o=ae.nextNode(),i=0,l=0,f=t[0];for(;f!==void 0;){if(i===f.index){let n;f.type===2?n=new Ce(o,o.nextSibling,this,a):f.type===1?n=new f.ctor(o,f.name,f.strings,this,a):f.type===6&&(n=new Ge(o,this,a)),this._$AV.push(n),f=t[++l]}i!==f?.index&&(o=ae.nextNode(),i++)}return ae.currentNode=re,r}p(a){let e=0;for(let t of this._$AV)t!==void 0&&(t.strings!==void 0?(t._$AI(a,t,e),e+=t.strings.length-2):t._$AI(a[e])),e++}},Ce=class s{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(a,e,t,r){this.type=2,this._$AH=c,this._$AN=void 0,this._$AA=a,this._$AB=e,this._$AM=t,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let a=this._$AA.parentNode,e=this._$AM;return e!==void 0&&a?.nodeType===11&&(a=e.parentNode),a}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(a,e=this){a=ne(this,a,e),be(a)?a===c||a==null||a===""?(this._$AH!==c&&this._$AR(),this._$AH=c):a!==this._$AH&&a!==oe&&this._(a):a._$litType$!==void 0?this.$(a):a.nodeType!==void 0?this.T(a):Sa(a)?this.k(a):this._(a)}O(a){return this._$AA.parentNode.insertBefore(a,this._$AB)}T(a){this._$AH!==a&&(this._$AR(),this._$AH=this.O(a))}_(a){this._$AH!==c&&be(this._$AH)?this._$AA.nextSibling.data=a:this.T(re.createTextNode(a)),this._$AH=a}$(a){let{values:e,_$litType$:t}=a,r=typeof t=="number"?this._$AC(a):(t.el===void 0&&(t.el=we.createElement(Wt(t.h,t.h[0]),this.options)),t);if(this._$AH?._$AD===r)this._$AH.p(e);else{let o=new Qe(r,this),i=o.u(this.options);o.p(e),this.T(i),this._$AH=o}}_$AC(a){let e=Ht.get(a.strings);return e===void 0&&Ht.set(a.strings,e=new we(a)),e}k(a){Ve(this._$AH)||(this._$AH=[],this._$AR());let e=this._$AH,t,r=0;for(let o of a)r===e.length?e.push(t=new s(this.O(ye()),this.O(ye()),this,this.options)):t=e[r],t._$AI(o),r++;r<e.length&&(this._$AR(t&&t._$AB.nextSibling,r),e.length=r)}_$AR(a=this._$AA.nextSibling,e){for(this._$AP?.(!1,!0,e);a!==this._$AB;){let t=zt(a).nextSibling;zt(a).remove(),a=t}}setConnected(a){this._$AM===void 0&&(this._$Cv=a,this._$AP?.(a))}},fe=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(a,e,t,r,o){this.type=1,this._$AH=c,this._$AN=void 0,this.element=a,this.name=e,this._$AM=r,this.options=o,t.length>2||t[0]!==""||t[1]!==""?(this._$AH=Array(t.length-1).fill(new String),this.strings=t):this._$AH=c}_$AI(a,e=this,t,r){let o=this.strings,i=!1;if(o===void 0)a=ne(this,a,e,0),i=!be(a)||a!==this._$AH&&a!==oe,i&&(this._$AH=a);else{let l=a,f,n;for(a=o[0],f=0;f<o.length-1;f++)n=ne(this,l[t+f],e,f),n===oe&&(n=this._$AH[f]),i||=!be(n)||n!==this._$AH[f],n===c?a=c:a!==c&&(a+=(n??"")+o[f+1]),this._$AH[f]=n}i&&!r&&this.j(a)}j(a){a===c?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,a??"")}},Ie=class extends fe{constructor(){super(...arguments),this.type=3}j(a){this.element[this.name]=a===c?void 0:a}},Ne=class extends fe{constructor(){super(...arguments),this.type=4}j(a){this.element.toggleAttribute(this.name,!!a&&a!==c)}},We=class extends fe{constructor(a,e,t,r,o){super(a,e,t,r,o),this.type=5}_$AI(a,e=this){if((a=ne(this,a,e,0)??c)===oe)return;let t=this._$AH,r=a===c&&t!==c||a.capture!==t.capture||a.once!==t.once||a.passive!==t.passive,o=a!==c&&(t===c||r);r&&this.element.removeEventListener(this.name,this,t),o&&this.element.addEventListener(this.name,this,a),this._$AH=a}handleEvent(a){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,a):this._$AH.handleEvent(a)}},Ge=class{constructor(a,e,t){this.element=a,this.type=6,this._$AN=void 0,this._$AM=e,this.options=t}get _$AU(){return this._$AM._$AU}_$AI(a){ne(this,a)}};var Ma=je.litHtmlPolyfillSupport;Ma?.(we,Ce),(je.litHtmlVersions??=[]).push("3.3.3");var Gt=(s,a,e)=>{let t=e?.renderBefore??a,r=t._$litPart$;if(r===void 0){let o=e?.renderBefore??null;t._$litPart$=r=new Ce(a.insertBefore(ye(),o),o,void 0,e??{})}return r._$AI(s),r};var Xe=globalThis,z=class extends Z{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let a=super.createRenderRoot();return this.renderOptions.renderBefore??=a.firstChild,a}update(a){let e=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(a),this._$Do=Gt(e,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return oe}};z._$litElement$=!0,z.finalized=!0,Xe.litElementHydrateSupport?.({LitElement:z});var Aa=Xe.litElementPolyfillSupport;Aa?.({LitElement:z});(Xe.litElementVersions??=[]).push("4.2.2");var Ke=[["rect",{width:"20",height:"5",x:"2",y:"3",rx:"1"}],["path",{d:"M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"}],["path",{d:"M10 12h4"}]];var Je=[["path",{d:"m12 19-7-7 7-7"}],["path",{d:"M19 12H5"}]];var Ye=[["path",{d:"m9 18 6-6-6-6"}]];var de=[["path",{d:"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"}],["path",{d:"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"}]];var et=[["rect",{width:"7",height:"7",x:"3",y:"3",rx:"1"}],["rect",{width:"7",height:"7",x:"14",y:"3",rx:"1"}],["rect",{width:"7",height:"7",x:"14",y:"14",rx:"1"}],["rect",{width:"7",height:"7",x:"3",y:"14",rx:"1"}]];var De=[["path",{d:"M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"}],["path",{d:"M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"}]];var tt=[["path",{d:"M3 5h.01"}],["path",{d:"M3 12h.01"}],["path",{d:"M3 19h.01"}],["path",{d:"M8 5h13"}],["path",{d:"M8 12h13"}],["path",{d:"M8 19h13"}]];var at=[["path",{d:"M4 5h16"}],["path",{d:"M4 12h16"}],["path",{d:"M4 19h16"}]];var rt=[["path",{d:"M5 12h14"}],["path",{d:"M12 5v14"}]];var ot=[["path",{d:"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"}],["path",{d:"M21 3v5h-5"}],["path",{d:"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"}],["path",{d:"M8 16H3v5"}]];var st=[["path",{d:"m21 21-4.34-4.34"}],["circle",{cx:"11",cy:"11",r:"8"}]];var it=[["path",{d:"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"}],["circle",{cx:"12",cy:"12",r:"3"}]];var Be=[["path",{d:"M14 9.536V7a4 4 0 0 1 4-4h1.5a.5.5 0 0 1 .5.5V5a4 4 0 0 1-4 4 4 4 0 0 0-4 4c0 2 1 3 1 5a5 5 0 0 1-1 3"}],["path",{d:"M4 9a5 5 0 0 1 8 4 5 5 0 0 1-8-4"}],["path",{d:"M5 21h14"}]];var jt='data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="%23208535" fill-rule="evenodd" d="M2 8Q6 7 10 10Q13 3 21 3C24 18 14 24 6 19Q1 15 2 8ZM6 13L10 17Q11 18 12 17L19 8Q19 6 17 6.7L10.9 14.2L7.5 11Q5 11 6 13Z"/></svg>';var Vt='data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="%239DF7AB" fill-rule="evenodd" d="M2 8Q6 7 10 10Q13 3 21 3C24 18 14 24 6 19Q1 15 2 8ZM6 13L10 17Q11 18 12 17L19 8Q19 6 17 6.7L10.9 14.2L7.5 11Q5 11 6 13Z"/></svg>';var Y='data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><ellipse cx="100" cy="177" rx="57" ry="8" fill="%2326b578" opacity=".45"/><path fill="%23ed6737" d="M55 108H145L135 164Q133 178 100 178T65 164Z"/><path fill="%23ff995d" d="M55 108H132Q130 180 66 166Z"/><ellipse cx="100" cy="108" rx="45" ry="7" fill="%23ffad70"/><ellipse cx="100" cy="108" rx="41" ry="4" fill="%23693925"/><path d="M100 109Q54 57 54 67" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(54 67) rotate(61) scale(0.96)"><path fill="%23207535" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%2360bd38" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q135 35 135 45" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(135 45) rotate(-62) scale(1)"><path fill="%23228438" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%237cc832" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q88 21 88 31" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(88 31) rotate(43) scale(1)"><path fill="%23369934" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%239fda39" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q151 65 151 75" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(151 75) rotate(-40) scale(0.95)"><path fill="%2317723c" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%2352b636" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q111 42 111 52" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(111 52) rotate(-14) scale(1)"><path fill="%23268e38" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%2391ce30" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q65 74 65 84" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(65 84) rotate(38) scale(0.85)"><path fill="%23389632" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%239bda39" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q103 67 103 77" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(103 77) rotate(22) scale(0.86)"><path fill="%2363b731" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%23d3ed57" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><g fill="%23fa6650"><ellipse cx="74" cy="146" rx="7" ry="4"/><ellipse cx="126" cy="146" rx="7" ry="4"/></g><path fill="none" stroke="%23321c1b" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" d="M77 138q6 -13 12 0M111 138q6 -13 12 0M92 146q8 11 16 0"/><path fill="%23ffbf13" d="M42 17q1 11 10 12q-9 1 -10 12q-1 -11 -10 -12q9 -1 10 -12M174 40l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3Z"/></svg>';async function Ba(s){let a=await createImageBitmap(s);try{let e=document.createElement("canvas"),t=Math.min(1,2400/Math.max(a.width,a.height));e.width=Math.max(1,Math.round(a.width*t)),e.height=Math.max(1,Math.round(a.height*t));let r=e.getContext("2d");r.fillStyle="#fff",r.fillRect(0,0,e.width,e.height),r.drawImage(a,0,0,e.width,e.height);for(let o of[.91,.8,.65,.5]){let i=e.toDataURL("image/jpeg",o).split(",")[1];if(i&&i.length<34e5)return i}throw new Error("Photo too large")}finally{a.close()}}var lt=class extends z{constructor(){super(...arguments);this.plant={};this.rooms=[];this.potMaterials=[];this.soilTypes=[];this.ro=!1;this.draft={};this.busy=!1;this.error="";this.photos=[];this.src="";this.uploading=!1;this.changed=!1;this.refresh=!1;this.t=(e,t)=>this.ro?t:e}static{this.properties={hass:{attribute:!1},plant:{attribute:!1},rooms:{attribute:!1},ro:{type:Boolean},potMaterials:{attribute:!1},soilTypes:{attribute:!1},draft:{state:!0},busy:{state:!0},error:{state:!0},photos:{state:!0},current:{state:!0},src:{state:!0},uploading:{state:!0}}}canLeave(){return!this.busy&&(!this.changed||confirm(this.t("Discard edits?","Renun\u021Bi la modific\u0103ri?")))}willUpdate(e){e.has("plant")&&(this.draft={...this.plant},this.current=void 0,this.src=this.error="",this.changed=this.refresh=this.uploading=!1,this.photos=[],this.plant.id&&this.run(()=>this.gallery("list")))}async run(e){if(!this.busy){this.busy=!0,this.error="";try{await e()}catch(t){this.error=t.code==="conflict"?this.t("This plant changed. Reopen it before editing.","Planta a fost modificat\u0103. Redeschide fi\u0219a \xEEnainte de editare."):t.message||this.t("Please try again.","\xCEncearc\u0103 din nou.")}finally{this.busy=!1}}}async gallery(e,t={}){let r=(o,i)=>this.hass.callWS({type:"leafroster/photos/"+o,plant_id:this.plant.id,...i});e!=="view"?(this.photos=(await r(e,t)).photos,e!=="list"&&(this.refresh=!0),this.uploading=!1,this.current=this.photos.find(o=>o.cover)||this.photos[0]):this.current=t,this.src="",this.current&&(this.src=(await r("get",{photo_id:this.current.id})).data)}upload(e){e.preventDefault();let t=new FormData(e.target),r=t.get("file");this.run(async()=>{if(!["image/jpeg","image/webp","image/png"].includes(r.type)||r.size>25e6)throw new Error(this.t("Choose a JPEG, PNG or WebP under 25 MB.","Alege un JPEG, PNG sau WebP sub 25 MB."));await this.gallery("upload",{data:await Ba(r),date:t.get("date"),caption:t.get("caption")})})}exit(e){this.dispatchEvent(new CustomEvent(e||this.refresh?"saved":"close",{detail:{id:e||this.plant.id}}))}save(e){let t=this.plant,r=t.id?{plant_id:t.id,expected_revision:t.revision}:{};if(e==="update"||e==="create")for(let[o,i]of Object.entries(this.draft))(!t.id||i!==t[o])&&(r[o]=i);if(e==="update"&&Object.keys(r).length===2){this.exit();return}this.run(async()=>{let o=await this.hass.callWS({type:"leafroster/plants/"+e,...r});this.exit(o.plant.id)})}get today(){return new Intl.DateTimeFormat("sv-SE",{timeZone:this.hass?.config?.time_zone}).format(new Date)}galleryView(){let{t:e,current:t}=this;return u`<section class="gallery">
      <div class="frame">
        <img
          class=${this.src?"":"leafy"}
          src=${this.src||Y}
          alt=${this.src?t?.caption||this.plant.name:"Leafy"}
        />
      </div>
      ${t?u`<p>${t.date} ${t.cover?" \xB7 "+e("Cover","Copert\u0103"):""}</p>
            <div>${t.caption}</div>
            <div class="strip">
              ${this.photos.map((r,o)=>u` <button
                    type="button"
                    aria-pressed=${r.id===t.id}
                    @click=${()=>this.run(()=>this.gallery("view",r))}
                  >
                    ${o+1} · ${r.date}
                  </button>`)}
            </div>`:c}
      ${this.plant.id?this.uploading?u`<form @submit=${this.upload}>
              <label
                >${e("Photo","Fotografie")}<input
                  type="file"
                  name="file"
                  required
                  accept="image/jpeg,image/png,image/webp"
              /></label>
              <label
                >${e("Taken on","Data fotografiei")}<input
                  type="date"
                  name="date"
                  required
                  max=${this.today}
                  value=${this.today}
              /></label>
              <label
                >${e("Caption","Descriere")}<input
                  name="caption"
                  maxlength="500"
              /></label>
              <button class="primary">${e("Upload","\xCEncarc\u0103")}</button>
              <button type="button" @click=${()=>this.uploading=!1}>
                ${e("Cancel","Renun\u021B\u0103")}
              </button>
            </form>`:u`<div class="actions">
              <button @click=${()=>this.uploading=!0}>
                + ${e("Photo","Fotografie")}
              </button>
              ${t&&!t.cover?u`<button
                    @click=${()=>this.run(()=>this.gallery("set_cover",{photo_id:t.id}))}
                  >
                    ${e("Set cover","Alege coperta")}
                  </button>`:c}
              ${t?u`<button
                    class="danger"
                    @click=${()=>confirm(e("Delete this photo permanently?","\u0218tergi definitiv fotografia?"))&&this.run(()=>this.gallery("delete",{photo_id:t.id}))}
                  >
                    ${e("Delete photo","\u0218terge poza")}
                  </button>`:c}
            </div>`:u`<p>
            ${e("Save the plant to add photos.","Salveaz\u0103 planta pentru a ad\u0103uga fotografii.")}
          </p>`}
    </section>`}field(e,t,r="text",o=[]){let i=this.draft[e]??"",l=f=>{let n=f.target,d=n.value;this.changed=!0,this.draft={...this.draft,[e]:d===""?null:e==="has_drainage"?d==="true":r==="number"?n.valueAsNumber:d}};return u`<label
      >${t}
      ${r==="select"?u`<select name=${e} @change=${l}>
            ${o.map(([f,n])=>u`<option
                  value=${f}
                  .selected=${String(f)===String(i)}
                >
                  ${n}
                </option>`)}
          </select>`:r==="notes"?u`<textarea
              name=${e}
              rows="4"
              maxlength="10000"
              .value=${i}
              @input=${l}
            ></textarea>`:u`<input
                name=${e}
                .value=${String(i)}
                type=${r}
                maxlength="255"
                @input=${l}
                ?required=${e==="name"}
                step="any"
                min=${r==="number"?"0.001":c}
                max=${r==="number"?"100000":r==="date"?this.today:c}
                list=${o.length?e:c}
              />
              ${o.length?u`<datalist id=${e}>
                    ${[...new Set(o)].map(f=>u`<option value=${f}></option>`)}
                  </datalist>`:c}`}
    </label>`}render(){let{t:e,draft:t,plant:r}=this,o=this.rooms.find(g=>g.area_id===t.area_id),i=[["sunny",e("Sunny","\xCEnsorit")],["partly_sunny",e("Partly sunny","Par\u021Bial \xEEnsorit")],["partly_shaded",e("Partly shaded","Par\u021Bial umbrit")],["shaded",e("Shaded","Umbrit")]],l=i.find(([g])=>g===o?.default_light)?.[1],f=this.rooms.map(g=>[g.area_id,g.name]);t.area_id&&!o&&f.push([t.area_id,e("Missing area","Zon\u0103 inexistent\u0103")]);let n=this.hass?.states||{},d=Object.keys(n).filter(g=>g.startsWith("sensor.")&&["moisture","humidity"].includes(n[g].attributes.device_class)).map(g=>[g,n[g].attributes.friendly_name||g]),p=t.soil_moisture_entity_id;p&&!d.some(([g])=>g===p)&&d.push([p,p]);let h=n[p],m=!!r.archived_at,x=this.ro?["Plastic","Teracot\u0103","Ceramic\u0103","Metal","Sticl\u0103","Beton"]:["Plastic","Terracotta","Ceramic","Metal","Glass","Concrete"],y=this.ro?["Universal","Cactu\u0219i \u0219i suculente","Orhidee","Citrice","Aroide"]:["Universal","Cacti & succulents","Orchids","Citrus","Aroids"];return u`
      <fieldset ?disabled=${this.busy}>
        <header>
          <button
            @click=${()=>{(!this.changed||confirm(e("Discard edits?","Renun\u021Bi la modific\u0103ri?")))&&this.exit()}}
          >
            ‹ ${e("Plants","Plante")}
          </button>
          <h2>
            ${r.id?[r.name,r.common_name].filter(Boolean).join(" \xB7 "):e("Add plant","Adaug\u0103 o plant\u0103")}
          </h2>
        </header>
        <main>
          ${this.galleryView()}
          <form
            @submit=${g=>{g.preventDefault(),this.save(r.id?"update":"create")}}
          >
            <section>
              <h3>${e("Plant details","Fi\u0219a plantei")}</h3>
              <div class="grid">
                ${this.field("name",e("Name or label *","Nume sau etichet\u0103 *"))}
                ${this.field("common_name",e("Common name","Denumire comun\u0103"))}
                ${this.field("scientific_name",e("Scientific name","Denumire \u0219tiin\u021Bific\u0103"))}
                ${this.field("cultivar",e("Variety","Varietate"))}
                ${this.field("area_id",e("Room","Camer\u0103"),"select",[["",e("Unassigned","Neatribuit\u0103")],...f])}
                ${this.field("light_override",e("Light","Lumin\u0103"),"select",[["",l?e("Room","Camer\u0103")+" \xB7 "+l:e("Use room default","Preia din camer\u0103")],...i])}
              </div>
            </section>
            <section>
              <h3>${e("Growth & pot","Cre\u0219tere \u0219i ghiveci")}</h3>
              <div class="grid">
                ${this.field("plant_size",e("Size","M\u0103rime"),"text",e("Small,Medium,Large,XL","Mic\u0103,Medie,Mare,XL").split(","))}
                ${this.field("height_cm",e("Height (cm)","\xCEn\u0103l\u021Bime (cm)"),"number")}
                ${this.field("pot_material",e("Pot material","Material ghiveci"),"text",[...x,...this.potMaterials||[]])}
                ${this.field("diameter_cm",e("Pot diameter (cm)","Diametru ghiveci (cm)"),"number")}
                ${this.field("soil_type",e("Soil","Substrat"),"text",[...y,...this.soilTypes||[]])}
                ${this.field("has_drainage",e("Drainage","Drenaj"),"select",[["",e("Unknown","Necunoscut")],["true",e("Yes","Da")],["false",e("No","Nu")]])}
                ${this.field("planting_date",e("Planting date","Data plant\u0103rii"),"date")}
                ${this.field("soil_moisture_entity_id",e("Soil moisture sensor","Senzor umiditate sol"),"select",[["",e("None","F\u0103r\u0103 senzor")],...d])}
              </div>
              ${p?u`<p>
                    ${e("Soil moisture","Umiditate sol")}:
                    ${!h||["unknown","unavailable"].includes(h.state)?e("Unavailable","Indisponibil"):h.state+" "+(h.attributes.unit_of_measurement||"")}
                  </p>`:c}
              ${this.field("notes",e("Notes","Noti\u021Be"),"notes")}
            </section>
            <footer>
              ${r.id?u`<button
                    class=${m?"":"danger"}
                    type="button"
                    ?disabled=${this.changed}
                    @click=${()=>{(m||confirm(e("Archive this plant? Photos are preserved.","Arhivezi planta? Fotografiile se p\u0103streaz\u0103.")))&&this.save(m?"restore":"archive")}}
                  >
                    ${m?e("Restore","Restaureaz\u0103"):e("Archive","Arhiveaz\u0103")}
                  </button>`:c}
              <button
                class="primary"
                ?disabled=${!t.name?.trim()||r.id&&!this.changed||this.uploading}
              >
                ${e("Save plant","Salveaz\u0103 planta")}
              </button>
            </footer>
          </form>
        </main>
      </fieldset>
      ${this.error?u`<aside role="alert">
            ${this.error}
            <button @click=${()=>this.error=""}>
              ${e("Dismiss","\xCEnchide")}
            </button>
          </aside>`:c}
    `}static{this.styles=N`
    :host {
      display: block;
      color: var(--ink);
      max-width: 1060px;
      margin: auto;
      overflow-wrap: anywhere;
    }
    * {
      box-sizing: border-box;
      min-width: 0;
    }
    fieldset {
      margin: 0;
      padding: 0;
      border: 0;
    }
    main,
    .grid {
      display: grid;
      gap: 14px;
      align-items: start;
    }
    main {
      grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    }
    .grid {
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 190px), 1fr));
    }
    header,
    footer,
    .actions,
    .strip {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    header {
      margin: 0 0 16px;
      gap: 16px;
    }
    h2,
    h3 {
      margin: 0;
      font-weight: 800;
      letter-spacing: -0.03em;
    }
    h3 {
      margin-bottom: 16px;
      font-size: 19px;
    }
    section,
    footer {
      padding: 18px;
      border: 1px solid var(--line);
      border-radius: 22px;
      background: var(--surface);
      margin-bottom: 12px;
    }
    .gallery {
      padding: 12px;
    }
    .frame {
      border-radius: 15px;
      overflow: hidden;
      background: var(--mint);
      display: grid;
      place-items: center;
    }
    img {
      display: block;
      width: 100%;
      height: min(42vh, 400px);
      object-fit: contain;
    }
    img.leafy {
      height: 154px;
    }
    button,
    input,
    select,
    textarea {
      font: inherit;
      color: inherit;
      border: 1px solid var(--line);
      border-radius: 13px;
      background: var(--bg);
      padding: 10px 12px;
      min-height: 44px;
    }
    label {
      display: grid;
      gap: 6px;
      color: var(--muted);
      font-size: 14px;
      font-weight: 600;
    }
    input,
    textarea,
    select {
      width: 100%;
      color: var(--ink);
      font-weight: 400;
      font-size: 16px;
    }
    textarea {
      resize: vertical;
    }
    button {
      cursor: pointer;
      background: var(--mint);
      font-size: 14px;
      font-weight: 700;
    }
    button:disabled {
      opacity: 0.55;
      cursor: default;
    }
    button:hover:enabled {
      filter: brightness(0.94);
    }
    :focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }
    button.primary,
    button[aria-pressed="true"] {
      background: var(--accent);
      color: var(--on-accent);
    }
    .danger,
    aside {
      color: #972d28;
      background: #ffe5dc;
    }
    footer {
      position: sticky;
      bottom: 8px;
      padding: 10px;
      justify-content: flex-end;
    }
    footer .primary {
      flex: 1;
    }
    .gallery form,
    label:has(textarea),
    .actions {
      margin-top: 16px;
    }
    .gallery label {
      margin-bottom: 12px;
    }
    .strip {
      overflow: auto;
      flex-wrap: nowrap;
      padding: 5px 0;
    }
    .strip button {
      flex: none;
    }
    aside {
      border-radius: 14px;
      position: sticky;
      bottom: 8px;
      z-index: 2;
      padding: 12px;
    }
    aside button {
      background: white;
    }
    @media (max-width: 720px) {
      main {
        grid-template-columns: 1fr;
        gap: 0;
      }
      img.leafy {
        height: 104px;
      }
    }
  `}};customElements.define("lr-editor",lt);var ee=N`
  :host {
    --bg: #fafbf8;
    --surface: #fff;
    --ink: #102d21;
    --muted: #52695d;
    --line: #dce7df;
    --accent: #217843;
    --on-accent: white;
    --mint: #ddf5e5;
    display: block;
    background: var(--bg);
    color: var(--ink);
    height: 100%;
    overflow: auto;
    font:
      16px/1.4 "Avenir Next",
      system-ui,
      sans-serif;
  }
  :host([dark]) {
    --bg: #101915;
    --surface: #1b2923;
    --ink: #fffaef;
    --muted: #bfd1c5;
    --line: #395144;
    --accent: #9df7ab;
    --on-accent: #102d21;
    --mint: #244934;
    color-scheme: dark;
  }
  * {
    box-sizing: border-box;
  }
  header {
    background: var(--surface);
    border-bottom: 1px solid var(--line);
  }
  header .row,
  main {
    max-width: 1180px;
    margin: auto;
    padding: 16px 4%;
  }
  main {
    padding-bottom: 110px;
  }
  .row,
  nav,
  b,
  button,
  .search,
  p {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .row {
    justify-content: space-between;
  }
  b {
    font-size: 23px;
    letter-spacing: -0.8px;
    margin-right: auto;
    gap: 5px;
  }
  b img {
    width: 32px;
  }
  button,
  input,
  textarea,
  select {
    color: inherit;
    font: inherit;
    border: 0;
    background: transparent;
    min-width: 0;
  }
  button {
    padding: 10px 14px;
    min-height: 44px;
    min-width: 44px;
    cursor: pointer;
    border-radius: 20px;
    justify-content: center;
    font-size: 15px;
    font-weight: 650;
    transition: background 0.16s;
  }
  button:hover,
  button[aria-pressed="true"] {
    background: var(--mint);
  }
  button:disabled {
    opacity: 0.55;
  }
  svg {
    width: 21px;
    height: 21px;
    flex: none;
  }
  button.primary {
    color: var(--on-accent);
    background: var(--accent);
    padding: 11px 20px;
    border-radius: 28px;
  }
  .primary:hover {
    filter: brightness(0.92);
  }
  h1 {
    font-size: clamp(28px, 4vw, 40px);
    letter-spacing: -1px;
    margin: 18px 0;
  }
  small {
    font-size: 0.76em;
    color: var(--muted);
  }
  .search,
  select,
  textarea,
  .chips button {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 16px;
    padding: 12px 16px;
  }
  .search {
    flex: 1;
    min-width: 0;
    color: var(--muted);
  }
  .search input {
    flex: 1;
    color: var(--ink);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 14px 2px 20px;
  }
  .chips button {
    flex: none;
    max-width: 100%;
    border-radius: 24px;
    padding: 7px 13px;
    gap: 8px;
    font-size: 14px;
    overflow-wrap: anywhere;
  }
  .chips .count {
    flex: none;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: var(--muted);
  }
  @container (max-width: 640px) {
    .chips {
      flex-wrap: nowrap;
      overflow-x: auto;
      scrollbar-width: thin;
      padding-bottom: 12px;
      margin-bottom: 8px;
    }
  }
  .chips button[aria-pressed="true"] {
    background: var(--mint);
    border-color: transparent;
  }
  .grid,
  .rooms {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(224px, 100%), 1fr));
    gap: 20px;
  }
  .card,
  .room {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 21px;
    box-shadow: 0 4px 10px #132f2108;
    overflow: hidden;
    text-align: left;
    overflow-wrap: anywhere;
  }
  .card {
    padding: 0;
    display: block;
    align-self: start;
  }
  .photo {
    width: 100%;
    aspect-ratio: 1.13;
    background: var(--mint);
    display: grid;
    place-items: center;
    position: relative;
  }
  .photo img {
    position: absolute;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .photo svg {
    height: 36%;
    width: 36%;
    color: var(--accent);
  }
  .card:nth-child(3n + 2) .photo {
    background: #ffdfca;
    color: #774333;
  }
  .card:nth-child(3n) .photo {
    background: #ebe1fa;
    color: #604289;
  }
  .card:nth-child(3n + 2) svg,
  .card:nth-child(3n) svg {
    color: inherit;
  }
  .info {
    padding: 14px 16px;
  }
  strong {
    font-size: 18px;
  }
  p {
    font-size: 14px;
    font-weight: 500;
    gap: 6px;
    margin: 6px 0;
    color: var(--muted);
  }
  p svg {
    width: 17px;
  }
  [role="alert"] {
    color: var(--ink);
    padding: 14px;
    border: 2px solid #ee7859;
    border-radius: 16px;
  }
  .compact {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  .compact .card {
    display: flex;
    padding: 8px;
    justify-content: start;
  }
  .compact .photo {
    width: 74px;
    border-radius: 14px;
    overflow: hidden;
    flex: none;
  }
  .rooms {
    grid-template-columns: repeat(auto-fill, minmax(min(305px, 100%), 1fr));
  }
  .room {
    padding: 22px;
    gap: 18px;
    justify-content: start;
  }
  .room div {
    flex: 1;
  }
  .empty {
    text-align: center;
    padding: 5vh 0;
  }
  .empty img {
    width: 180px;
  }
  .form {
    max-width: 650px;
    margin: auto;
  }
  .form label {
    display: block;
    margin: 18px 0;
    font-weight: 600;
  }
  textarea,
  select {
    display: block;
    width: 100%;
    margin-top: 5px;
    font-weight: 400;
  }
  textarea {
    min-height: 110px;
  }
  .batch fieldset {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    border: 1px solid var(--line);
    border-radius: 16px;
    background: var(--surface);
    margin: 0 0 15px;
    min-width: 0;
  }
  .batch select {
    width: auto;
    max-width: 100%;
    margin: 0;
  }
  .batch input:not([type="checkbox"]) {
    background: var(--bg);
    padding: 10px;
    border: 1px solid var(--line);
    border-radius: 10px;
  }
  .card[aria-pressed="true"] {
    outline: 3px solid var(--accent);
    outline-offset: -3px;
  }
  .card[aria-pressed="true"] .photo:after {
    content: "✓";
    position: absolute;
    top: 10px;
    right: 10px;
    padding: 4px 10px;
    background: var(--accent);
    color: var(--on-accent);
    border-radius: 50%;
  }
  .viewport {
    position: relative;
    container-type: inline-size;
    height: 100dvh;
    max-height: 100%;
  }
  .scroll {
    height: 100%;
    overflow: auto;
  }
  @container (max-width: 1080px) {
    nav {
      position: absolute;
      inset: auto 0 0;
      background: var(--surface);
      border-top: 1px solid var(--line);
      padding: 7px 4px calc(7px + env(safe-area-inset-bottom));
      z-index: 5;
      justify-content: space-evenly;
      gap: 0;
    }
    nav button {
      flex-direction: column;
      gap: 2px;
      min-width: 0;
      padding: 6px;
      font-size: clamp(10px, 3cqw, 13px);
    }
    header .row {
      padding: 9px 3%;
      gap: 3px;
    }
    main {
      padding-top: 4px;
    }
    .grid:not(.compact) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }
    .photo {
      aspect-ratio: 1;
    }
    .info {
      padding: 10px;
    }
    strong {
      font-size: 16px;
    }
    .primary span {
      display: none;
    }
    button.primary {
      padding: 12px;
    }
  }
`;var Zt='data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><ellipse cx="100" cy="177" rx="57" ry="8" fill="%2326b578" opacity=".45"/><path fill="%23ed6737" d="M55 108H145L135 164Q133 178 100 178T65 164Z"/><path fill="%23ff995d" d="M55 108H132Q130 180 66 166Z"/><ellipse cx="100" cy="108" rx="45" ry="7" fill="%23ffad70"/><ellipse cx="100" cy="108" rx="41" ry="4" fill="%23693925"/><path d="M100 109Q54 57 54 67" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(54 67) rotate(61) scale(0.96)"><path fill="%23207535" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%2360bd38" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q135 35 135 45" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(135 45) rotate(-62) scale(1)"><path fill="%23228438" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%237cc832" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q88 21 88 31" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(88 31) rotate(43) scale(1)"><path fill="%23369934" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%239fda39" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q151 65 151 75" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(151 75) rotate(-40) scale(0.95)"><path fill="%2317723c" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%2352b636" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q111 42 111 52" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(111 52) rotate(-14) scale(1)"><path fill="%23268e38" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%2391ce30" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q65 74 65 84" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(65 84) rotate(38) scale(0.85)"><path fill="%23389632" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%239bda39" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q103 67 103 77" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(103 77) rotate(22) scale(0.86)"><path fill="%2363b731" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%23d3ed57" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><g fill="%23fa6650"><ellipse cx="74" cy="146" rx="7" ry="4"/><ellipse cx="126" cy="146" rx="7" ry="4"/></g><path fill="none" stroke="%23321c1b" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" d="M78 135q5 7 11 0M111 135q6 7 11 0M98 148a2 3 0 1 0 4 0a2 3 0 1 0 -4 0"/></svg>';var Xt='data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><ellipse cx="100" cy="177" rx="57" ry="8" fill="%2326b578" opacity=".45"/><path fill="%23ed6737" d="M55 108H145L135 164Q133 178 100 178T65 164Z"/><path fill="%23ff995d" d="M55 108H132Q130 180 66 166Z"/><ellipse cx="100" cy="108" rx="45" ry="7" fill="%23ffad70"/><ellipse cx="100" cy="108" rx="41" ry="4" fill="%23693925"/><path d="M100 109Q54 57 54 67" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(54 67) rotate(61) scale(0.96)"><path fill="%23207535" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%2360bd38" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q135 35 135 45" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(135 45) rotate(-62) scale(1)"><path fill="%23228438" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%237cc832" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q88 21 88 31" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(88 31) rotate(43) scale(1)"><path fill="%23369934" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%239fda39" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q151 65 151 75" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(151 75) rotate(-40) scale(0.95)"><path fill="%2317723c" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%2352b636" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q111 42 111 52" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(111 52) rotate(-14) scale(1)"><path fill="%23268e38" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%2391ce30" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q65 74 65 84" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(65 84) rotate(38) scale(0.85)"><path fill="%23389632" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%239bda39" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q103 67 103 77" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(103 77) rotate(22) scale(0.86)"><path fill="%2363b731" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%23d3ed57" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><g fill="%23fa6650"><ellipse cx="74" cy="146" rx="7" ry="4"/><ellipse cx="126" cy="146" rx="7" ry="4"/></g><path fill="none" stroke="%23321c1b" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" d="M77 138l11 -4 -9 -5M123 138l-11 -4 9 -5"/><path fill="%23391922" d="M88 144H112Q100 172 88 144"/><path fill="%23ff6171" d="M94 153Q100 147 106 153Q100 162 94 153"/><path fill="%23ffbf13" d="M42 17q1 11 10 12q-9 1 -10 12q-1 -11 -10 -12q9 -1 10 -12M174 40l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3Z"/><path stroke="%23ff7966" stroke-width="6" d="M18 45l7 7M166 17l-5 9M174 136l8 -6"/><path stroke="%239e89ff" stroke-width="6" d="M23 130l10 5M137 10v10M11 96l9 -2"/></svg>';var Kt='data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><ellipse cx="100" cy="177" rx="57" ry="8" fill="%2326b578" opacity=".45"/><path fill="%23ed6737" d="M55 108H145L135 164Q133 178 100 178T65 164Z"/><path fill="%23ff995d" d="M55 108H132Q130 180 66 166Z"/><ellipse cx="100" cy="108" rx="45" ry="7" fill="%23ffad70"/><ellipse cx="100" cy="108" rx="41" ry="4" fill="%23693925"/><path d="M100 109Q54 57 54 67" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(54 67) rotate(61) scale(0.96)"><path fill="%23207535" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%2360bd38" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q135 35 135 45" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(135 45) rotate(-62) scale(1)"><path fill="%23228438" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%237cc832" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q88 21 88 31" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(88 31) rotate(43) scale(1)"><path fill="%23369934" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%239fda39" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q151 65 151 75" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(151 75) rotate(-40) scale(0.95)"><path fill="%2317723c" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%2352b636" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q111 42 111 52" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(111 52) rotate(-14) scale(1)"><path fill="%23268e38" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%2391ce30" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q65 74 65 84" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(65 84) rotate(38) scale(0.85)"><path fill="%23389632" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%239bda39" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><path d="M100 109Q103 67 103 77" fill="none" stroke="%23296733" stroke-width="4"/><g transform="translate(103 77) rotate(22) scale(0.86)"><path fill="%2363b731" d="M0 0C-22 -18 -39 7 0 42C37 10 23 -18 0 0"/><path fill="%23d3ed57" d="M0 0C-22 -18 -39 7 0 42Q-3 15 0 0"/><path d="M0 3Q-3 14 0 36M0 15Q-7 6 -14 6M0 22Q7 11 14 11" fill="none" stroke="%23efffa2" stroke-width="2" opacity=".58"/></g><g fill="%23fa6650"><ellipse cx="74" cy="146" rx="7" ry="4"/><ellipse cx="126" cy="146" rx="7" ry="4"/></g><path fill="none" stroke="%23321c1b" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" d="M78 131l8 -4M122 131l-8 -4M84 137v3M116 137v3M94 152q6 -7 12 0"/></svg>';var Fe=["watering","fertilizing","misting","cleaning"],za={watering:["Water","Udare"],fertilizing:["Fertilize","Fertilizare"],misting:["Mist","Pulverizare"],cleaning:["Clean leaves","Cur\u0103\u021Bare frunze"],repotting:["Repot","Schimbare ghiveci"],unconfigured:["Needs setup","De configurat"],inactive_season:["Off season","Sezon inactiv"],disabled:["Disabled","Dezactivat"],suppressed:["Blocked by room","Oprit\u0103 \xEEn camer\u0103"],due_today:["Today","Ast\u0103zi"],upcoming:["Upcoming","\xCEn cur\xE2nd"],overdue:["Overdue","Restant\u0103"],complete:["Done","Efectuat"],skip:["Skip","Omite"],postpone:["Postpone","Am\xE2n\u0103"],today:["Today","Ast\u0103zi"],profiles:["Profiles","Profiluri"],history:["History","Istoric"],calendar:["Calendar","Calendar"],projected:["Projected","Estimare"],due:["Due now","Scadente"],all:["All","Toate"]},nt=class extends z{constructor(){super(...arguments);this.ro=!1;this.covers=new Map;this.initial="";this.rooms=[];this.month="";this.day="";this.filters={};this.selection=new Set;this.pid="";this.tab="today";this.busy=!1;this.error="";this.draft=null;this.offset=0;this.action=null;this.t=(e,t)=>this.ro?t:e;this.label=e=>za[e]?.[this.ro?1:0]||e;this.plantById=new Map}static{this.properties={hass:{attribute:!1},ro:{type:Boolean},covers:{attribute:!1},initial:{},rooms:{attribute:!1},month:{state:!0},day:{state:!0},filters:{state:!0},selection:{state:!0},data:{state:!0},pid:{},tab:{},busy:{},error:{},draft:{state:!0},offset:{},action:{state:!0}}}connectedCallback(){super.connectedCallback(),this.pid=this.initial||"",this.load(),this.timer=setInterval(()=>{!document.hidden&&!this.busy&&!this.draft&&!this.action&&!this.selection.size&&this.load(null,this.offset)},6e4)}disconnectedCallback(){clearInterval(this.timer),super.disconnectedCallback()}async load(e,t=0){if(!this.busy){this.busy=!0,this.error="";try{if(!e&&(this.draft||this.action)){if(!confirm(this.t("Discard edits and reload?","Renun\u021Bi la modific\u0103ri \u0219i re\xEEncarci?")))return;this.draft=this.action=null}let r=()=>crypto.randomUUID?.()??"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,l=>{let f=crypto.getRandomValues(new Uint8Array(1))[0]&15;return(l==="x"?f:f&3|8).toString(16)}),o={type:"leafroster/care/apply",expected_revision:this.data?.revision,...e};if(e&&(["configure","profile_save","postpone"].includes(e.action)||e.items)){let f=(await this.hass.callWS({...o,request_id:r(),preview:!0})).tasks.flatMap((n,d)=>{let p=this.data.tasks[d];if(!p||p.plant_id!==n.plant_id||p.activity!==n.activity)return[];let h=m=>m.projections.join(" \u2192 ")||this.label(m.status);return h(n)===h(p)?[]:[this.name(n.plant_id)+" \xB7 "+this.label(n.activity)+`
`+h(p)+" \u21D2 "+h(n)]});if((f.length||e.items)&&!confirm((e.items?this.label(e.action)+" \xB7 ":"")+this.t("Apply changes?","Aplici modific\u0103rile?")+" ("+(e.items?.length??f.length)+`)
`+f.slice(0,8).join(`
`)+(f.length>8?`
\u2026`:"")))return}let i=await this.hass.callWS(e?{type:"leafroster/care/apply",expected_revision:this.data.revision,request_id:r(),...e}:{type:"leafroster/care/list",offset:t,...this.tab==="history"?this.historyParams():{}});if(this.data=i,this.selection=new Set,this.offset=t,e&&(this.draft=this.action=null),this.tab==="calendar"){this.month||=i.today.slice(0,7);let l=await this.hass.callWS({type:"leafroster/calendar/list",month:this.month});this.data={...i,occurrences:l.occurrences}}}catch(r){this.tab==="calendar"&&this.data&&(this.data={...this.data,occurrences:null}),this.tab==="history"&&this.data&&(this.data={...this.data,history:[],more:!1}),this.dispatchEvent(new CustomEvent("top")),this.error=r.code==="conflict"?this.t("Data changed. Refresh and retry.","Date modificate. Re\xEEncarc\u0103 \u0219i \xEEncearc\u0103 din nou."):r.code==="invalid_care"?this.t("Check the schedule, date and activity. A postponement must reach at least today.","Verific\u0103 programul, data \u0219i activitatea. Am\xE2narea trebuie s\u0103 ajung\u0103 cel pu\u021Bin p\xE2n\u0103 azi."):r.message||String(r)}finally{this.busy=!1}}}get plant(){return this.data.plants.find(e=>e.id===this.pid)}get active(){return this.data.plants.filter(e=>!e.archived_at)}get tasks(){return this.data.tasks.filter(e=>e.plant_id===this.pid)}name(e){let t=this.plantById.get(e);return[t?.name,t?.common_name].filter(Boolean).join(" \xB7 ")}open(e=""){this.selection=new Set,this.pid=e,this.draft=this.action=null,this.error="",this.dispatchEvent(new CustomEvent("top"))}profilePicker(){let e=this.plant,t=this.t;return u`<label
      >${t("Care profile","Profil de \xEEngrijire")}<select
        @change=${r=>{let o=r.target.value;r.target.value=e.profile_id||"",confirm(t("Update inherited schedules and keep individual rules?","Actualizezi programele mo\u0219tenite \u0219i p\u0103strezi regulile individuale?"))&&this.load({action:"configure",plant_id:e.id,profile_id:o||null})}}
      >
        <option value="">${t("Independent","Independent")}</option>
        ${this.data.profiles.map(r=>u`<option value=${r.id} .selected=${r.id===e.profile_id}>
              ${r.name}
            </option>`)}
      </select></label
    >`}repotFields(e,t){let r=this.t,o=e?.enabled?e.interval_months?"repeat":"fixed":"off",i=e?.interval_months||12,l=i%12===0,f=this.plant?.states?.repotting,n=!t&&!f?.last_completed_date&&!f?.last_skip_effective_date,d=!!this.plant?.profile_id&&!this.plant?.overrides.repotting,p=h=>{let m=h.target.form.elements,x=!!m.inherit?.checked,y=x?!!this.data.profiles.find(g=>g.id===this.plant.profile_id)?.rules.repotting?.enabled:m.repotMode.value==="repeat";m.repotMode.disabled=x;for(let[g,P]of[[m.cycle,y&&!x],[m.fixed,m.repotMode.value==="fixed"&&!x],[m.seed,y]])g&&(g.hidden=!P,g.disabled=!P)};return u`<section>
      <h3>${this.label("repotting")}</h3>
      ${!t&&this.plant.profile_id?u`<label
            ><input
              type="checkbox"
              name="inherit"
              .checked=${d}
              @change=${p}
            />
            ${r("Use profile rule","Folose\u0219te regula profilului")}</label
          >`:c}
      <label
        >${r("Schedule type","Tip de program")}
        <select name="repotMode" ?disabled=${d} @change=${p}>
          <option value="off" .selected=${o==="off"}>
            ${r("Disabled","Dezactivat")}
          </option>
          <option value="repeat" .selected=${o==="repeat"}>
            ${r("Recurring","Recurent")}
          </option>
          ${t?c:u`<option value="fixed" .selected=${o==="fixed"}>
                ${r("Fixed date","Dat\u0103 fix\u0103")}
              </option>`}
        </select></label
      >
      ${t?c:u`<fieldset
            name="fixed"
            ?hidden=${o!=="fixed"||d}
            ?disabled=${o!=="fixed"||d}
          >
            <label
              >${r("Next date","Urm\u0103toarea dat\u0103")}<input
                type="date"
                name="next"
                .value=${e?.next_date||""}
            /></label>
          </fieldset>`}
      <fieldset
        name="cycle"
        ?hidden=${o!=="repeat"||d}
        ?disabled=${o!=="repeat"||d}
      >
        <div class="actions">
          ${[6,12,24,36].map((h,m)=>u`<button
                type="button"
                class="mint"
                @click=${x=>{let y=x.target.form.elements;y.period.value=h===6?6:h/12,y.unit.value=h===6?"1":"12",y.period.max=h===6?"1200":"100"}}
              >
                ${this.ro?["6 luni","1 an","2 ani","3 ani"][m]:["6 months","1 year","2 years","3 years"][m]}
              </button>`)}
        </div>
        <div class="actions">
          <label
            >${r("Every","La fiecare")}<input
              name="period"
              required
              min="1"
              max=${l?100:1200}
              type="number"
              .value=${String(l?i/12:i)}
          /></label>
          <label
            >${r("Unit","Unitate")}<select
              name="unit"
              @change=${h=>h.target.form.elements.period.max=1200/Number(h.target.value)}
            >
              <option value="1" .selected=${!l}>
                ${r("Months","Luni")}
              </option>
              <option value="12" .selected=${l}>
                ${r("Years","Ani")}
              </option>
            </select></label
          >
        </div>
        <strong>${r("Allowed months","Luni permise")}</strong>
        <div class="months">
          ${Array.from({length:12},(h,m)=>u`<label
                ><input
                  type="checkbox"
                  name="allowed"
                  value=${m+1}
                  .checked=${e?.allowed_months?.includes(m+1)??!0}
                />${this.monthLabel(m+1)}</label
              >`)}
        </div>
        <p>
          ${r("Outside these months, repotting moves to the first day of the next allowed month.","Dac\u0103 data cade \xEEn afara perioadei, replantarea se mut\u0103 \xEEn prima zi a urm\u0103toarei luni permise.")}
        </p>
      </fieldset>
      ${n?u`<fieldset
            name="seed"
            ?hidden=${o!=="repeat"}
            ?disabled=${o!=="repeat"}
          >
            <label
              >${r("First due date","Prima dat\u0103 programat\u0103")}<input
                type="date"
                name="first"
                .value=${f?.first_due_date||e?.next_date||""}
            /></label>
          </fieldset>`:c}
    </section>`}monthLabel(e){return new Date(2026,e-1,1).toLocaleString(this.ro?"ro":"en",{month:"short"})}ruleFields(e,t){let r=this.t;return u`<section>
      <h3>${this.label(e)}</h3>
      <label
        ><input type="checkbox" name=${e} .checked=${!!t?.enabled} /> ${r("Enabled","Activ")}</label
      >
      <p>
        ${r("Days between tasks by month \xB7 0 pauses the month","Interval \xEEn zile pe lun\u0103 \xB7 0 dezactiveaz\u0103 luna")}
      </p>
      <div class="months">
        ${Array.from({length:12},(o,i)=>u`<label
              >${new Date(2026,i,1).toLocaleString(this.ro?"ro":"en",{month:"short"})}<input
                required
                type="number"
                name=${e+i}
                min="0"
                max="730"
                .value=${String(t?.intervals?.[i]??0)}
            /></label>`)}
      </div>
      <button
        type="button"
        @click=${o=>{let i=o.target.form;for(let l=1;l<12;l++)i.elements[e+l].value=i.elements[e+0].value}}
      >
        ${r("Copy January to all months","Copiaz\u0103 ianuarie \xEEn toate lunile")}
      </button>
    </section>`}form(){let e=this.draft,t=this.t,r=this.plant;return u`<form @submit=${i=>{i.preventDefault();let l=new FormData(i.target),f=l.get("repotMode"),n=l.getAll("allowed").map(Number);if(f==="repeat"&&!n.length){this.error=t("Select at least one month","Selecteaz\u0103 cel pu\u021Bin o lun\u0103"),this.dispatchEvent(new CustomEvent("top"));return}let d=f==="fixed"?{enabled:!0,next_date:l.get("next")||null}:f==="repeat"?{enabled:!0,interval_months:Number(l.get("period"))*Number(l.get("unit")),allowed_months:n}:e.activity?{enabled:!1,next_date:null}:null,p=h=>({enabled:l.has(h),intervals:Array.from({length:12},(m,x)=>Number(l.get(h+x)))});if(e.activity){let h={action:"configure",plant_id:this.pid,activity:e.activity};l.has("first")&&(h.first_due_date=l.get("first")||null),l.has("inherit")?h.rule=null:h.rule=e.activity==="repotting"?d:p(e.activity),this.load(h)}else{let h=Object.fromEntries(Fe.map(m=>[m,p(m)]));d&&(h.repotting=d),this.load({action:"profile_save",profile_id:e.id||null,name:l.get("name"),rules:h})}}}>
      ${e.activity?u`
            <h2>${this.name(r.id)}</h2>
            ${e.activity==="repotting"?this.repotFields(e.rule,!1):u` ${r.profile_id?u`<label
                        ><input
                          type="checkbox"
                          name="inherit"
                          .checked=${!r.overrides[e.activity]}
                          @change=${i=>{i.target.form.querySelector("fieldset").disabled=i.target.checked}}
                        />
                        ${t("Use profile rule","Folose\u0219te regula profilului")}</label
                      >`:c}
                  <fieldset
                    ?disabled=${!!r.profile_id&&!r.overrides[e.activity]}
                  >
                    ${this.ruleFields(e.activity,e.rule)}
                  </fieldset>
                  ${!e.last_completed_date&&!r.states[e.activity]?.last_skip_effective_date?u`<label
                        >${t("First due date","Prima dat\u0103 programat\u0103")}<input
                          type="date"
                          name="first"
                          .value=${e.first_due_date||""}
                      /></label>`:c}`}
          `:u`<label
              >${t("Profile name","Nume profil")}<input
                name="name"
                required
                maxlength="255"
                .value=${e.name||""}
            /></label>
            <p>
              ${t("Plants using this profile","Plante cu acest profil")}:
              ${this.data.plants.filter(i=>e.id&&i.profile_id===e.id).map(i=>i.name).join(", ")||"\u2014"}
            </p>
            ${Fe.map(i=>this.ruleFields(i,e.rules[i]))}${this.repotFields(e.rules.repotting,!0)}`}
      <div class="actions">
        <button type="button" @click=${()=>this.draft=null}>
          ${t("Cancel","Anuleaz\u0103")}</button
        ><button class="primary">${t("Save","Salveaz\u0103")}</button>
      </div>
    </form>`}task(e){let t=this.t,r=e.activity,o=this.plantById.get(e.plant_id),i=["due_today","overdue","upcoming"].includes(e.status),l=this.action===e;return u`<section class="task">
      <div class="row">
        ${!this.pid&&i?u`<input
              type="checkbox"
              aria-label=${t("Select","Selecteaz\u0103")+" "+this.name(o.id)+" \xB7 "+this.label(r)}
              .checked=${this.selection.has(this.key(e))}
              @change=${f=>{let n=new Set(this.selection);f.target.checked?n.add(this.key(e)):n.delete(this.key(e)),this.selection=n,this.action=null}}
            />`:c}
        <div class="task-title">
          ${this.pid?c:u`<button class="link" @click=${()=>this.open(o.id)}>
                ${this.covers.has(o.id)?u`<img
                      width="46"
                      height="46"
                      src=${this.covers.get(o.id)}
                      alt=""
                    />`:c}${this.name(o.id)}
              </button>`} <strong>${this.label(r)}</strong> ·
          <span class=${e.status}>${this.label(e.status)}</span> ${e.due_date||""}
        </div>
        ${this.pid?u`<button
              @click=${()=>{this.action=null,this.draft=e}}
            >
              ${t("Schedule","Program")}
            </button>`:c}
      </div>
      ${this.pid?u`<p>
              ${o.overrides[r]?t("Individual","Individual"):e.rule?t("Inherited","Mo\u0219tenit"):"\u2014"}
              · ${t("Last done","Ultima efectuare")}:
              ${e.last_completed_date||"\u2014"}
            </p>
            ${e.rule?.interval_months?u`<p>
                  ${t("Every","La fiecare")} ${e.rule.interval_months}
                  ${t("months","luni")} ·
                  ${e.rule.allowed_months.map(f=>this.monthLabel(f)).join(", ")}
                </p>`:c}
            ${e.projections.length>1?u`<p>
                  ${t("Projected","Estim\u0103ri")}:
                  ${e.projections.slice(1).join(" \xB7 ")}
                </p>`:c}`:c}
      ${i||e.status==="unconfigured"&&(e.rule?.intervals?.[Number(this.data.today.slice(5,7))-1]||e.rule?.allowed_months?.includes(Number(this.data.today.slice(5,7))))?u` ${l?u`<form
                @submit=${f=>{f.preventDefault();let n=new FormData(f.target),d=f.submitter?.value;d&&(d==="skip"&&!confirm(t("Skip this occurrence?","Omi\u021Bi aceast\u0103 activitate?"))||this.load({action:d,plant_id:o.id,activity:r,...d==="complete"?{effective_date:n.get("date")}:d==="postpone"?{days:Number(n.get("days"))}:{}}))}}
              >
                <div class="actions">
                  <input
                    required
                    type="date"
                    name="date"
                    max=${this.data.today}
                    .value=${this.data.today}
                    aria-label=${t("Completion date","Data efectu\u0103rii")}
                  /><button class="primary" value="complete">
                    ${this.label("complete")}
                  </button>
                </div>
                ${i?u`<div class="actions">
                      <label
                        >${t("Days from due date","Zile de la scaden\u021B\u0103")}<input
                          name="days"
                          type="number"
                          min="1"
                          max="730"
                          value="2" /></label
                      ><button value="postpone">
                        ${this.label("postpone")}</button
                      ><button value="skip">${this.label("skip")}</button>
                    </div>`:c}
                <button type="button" @click=${()=>this.action=null}>
                  ${t("Cancel","Anuleaz\u0103")}
                </button>
              </form>`:this.selection.size?c:u`<button class="mint" @click=${()=>this.action=e}>
                  ${t("Log care","\xCEnregistreaz\u0103 \xEEngrijirea")}
                </button>`}`:c}
    </section>`}key(e){return e.plant_id+":"+e.activity}setFilter(e,t){this.action=null,this.selection=new Set,this.filters={...this.filters,[e]:t},this.tab==="history"&&this.load()}historyParams(){return Object.fromEntries(Object.entries(this.filters).filter(([,e])=>e).map(([e,t])=>["history_"+e,t]))}matchesFilter(e){let{plant_id:t,activity:r,area_id:o}=this.filters;return(!t||e.plant_id===t)&&(!r||e.activity===r)&&(!o||(this.plantById.get(e.plant_id)?.area_id||"_none")===o)}filterBar(){let e=this.t,t=this.filters,r=this.tab==="history",o=(l,f,n,d=e("All","Toate"))=>u`<label
        >${f}
        <select
          name=${l}
          @change=${p=>this.setFilter(l,p.target.value)}
        >
          ${[["",d],...n].map(([p,h])=>u`<option value=${p} .selected=${p===(t[l]||"")}>
                ${h}
              </option>`)}
        </select></label
      >`,i=new Map(this.rooms.map(l=>[l.area_id,l.name]));for(let l of this.data.plants)l.area_id&&!i.has(l.area_id)&&i.set(l.area_id,l.room||e("Missing area","Zon\u0103 inexistent\u0103"));return r||i.set("_none",e("Unassigned","F\u0103r\u0103 zon\u0103")),u`<div class="filters">
      ${o("area_id",e("Room","Camer\u0103"),[...i])}
      ${o("activity",e("Activity","Activitate"),[...Fe,"repotting"].map(l=>[l,this.label(l)]))}
      ${o("plant_id",e("Plant","Plant\u0103"),(r?this.data.plants:this.active).map(l=>[l.id,this.name(l.id)]))}
      ${r?u`<label
            >${e("Date","Data")}<input
              type="date"
              name="date"
              .value=${t.date||""}
              @change=${l=>this.setFilter("date",l.target.value)}
          /></label>`:this.tab==="today"?o("status",e("Status","Stare"),["due_today","overdue","upcoming","unconfigured","disabled","inactive_season","suppressed","all"].map(l=>[l,this.label(l)]),this.label("due")):c}
    </div>`}bulk(e){let t=this.t,r=e.filter(l=>this.selection.has(this.key(l)));if(!e.length)return c;let o=r.length===e.length,i=l=>{l.preventDefault();let f=l.submitter?.value;if(!f||!r.length||r.length>250)return;let n=new FormData(l.target);this.load({action:f,items:r.map(({plant_id:d,activity:p})=>({plant_id:d,activity:p})),...f==="postpone"?{days:Number(n.get("days"))}:f==="complete"?{effective_date:n.get("date")}:{}})};return u`<div class="selection">
      <div class="actions">
        <button
          class="mint"
          @click=${()=>{this.selection=o?new Set:new Set(e.map(l=>this.key(l))),this.action=null}}
        >
          ${o?t("Clear selection","Anuleaz\u0103 selec\u021Bia"):t("Select all eligible","Selecteaz\u0103 toate eligibile")}
          (${e.length})
        </button>
        <strong>${r.length} ${t("selected","selectate")}</strong>
        ${r.length&&!o?u`<button @click=${()=>this.selection=new Set}>
              ${t("Clear","Deselecteaz\u0103")}
            </button>`:c}
      </div>
      ${r.length>250?u`<p role="alert">
            ${t("Select at most 250 tasks.","Selecteaz\u0103 cel mult 250 de activit\u0103\u021Bi.")}
          </p>`:r.length?u`<form class="actions" @submit=${i}>
              <label
                >${t("Completion date","Data efectu\u0103rii")}<input
                  name="date"
                  type="date"
                  required
                  .value=${this.data.today}
                  max=${this.data.today}
              /></label>
              <button class="primary" value="complete">
                ${this.label("complete")}
              </button>
              <label
                >${t("Days from due date","Zile de la scaden\u021B\u0103")}<input
                  type="number"
                  name="days"
                  value="2"
                  min="1"
                  max="730"
                  required
              /></label>
              <button class="mint" value="postpone">
                ${this.label("postpone")}
              </button>
              <button value="skip">${this.label("skip")}</button>
            </form>`:c}
    </div>`}todayList(e,t){let r=this.t,o=this.filters.status,i=(o?e.filter(n=>o==="all"||n.status===o):t).filter(n=>this.matchesFilter(n)),l=i.filter(n=>["overdue","due_today","upcoming"].includes(n.status)),f=new Map;for(let n of i){let d=this.plantById.get(n.plant_id)?.area_id||"";f.has(d)||f.set(d,[]),f.get(d).push(n)}return u`
      ${this.filterBar()}
      <div class="actions counts">
        ${[...Fe,"repotting"].map(n=>{let d=i.filter(p=>p.activity===n).length;return d?u`<span class=${n}>${this.label(n)} · ${d}</span>`:c})}
      </div>
      ${this.bulk(l)}
      ${i.length?c:u`<p>
            ${r("No activities match this view.","Nicio activitate pentru filtrele alese.")}
          </p>`}
      ${[...f].map(([n,d])=>u`<h3>
              ${n?this.plantById.get(d[0].plant_id)?.room||r("Missing area","Zon\u0103 inexistent\u0103"):r("Unassigned","F\u0103r\u0103 zon\u0103")}
              · ${d.length}
            </h3>
            ${d.map(p=>this.task(p))}`)}
    `}calendar(){if(!this.month)return c;let e=this.t,[t,r]=this.month.split("-").map(Number),o=new Date(t,r-1,1),i=p=>Math.abs(Date.UTC(t,r-1+p,1)-Date.parse(this.data.today))<=1096*864e5,l=p=>{let h=new Date(t,r-1+p,1);this.month=h.getFullYear()+"-"+String(h.getMonth()+1).padStart(2,"0"),this.day="",this.load()},f=this.ro?"ro-RO":"en-GB",n=new Map;for(let p of this.data.occurrences||[])this.matchesFilter(p)&&(n.has(p.date)||n.set(p.date,[]),n.get(p.date).push(p));let d=[...n].filter(([p])=>!this.day||this.day===p);return u`<div class="row">
        <button
          aria-label=${e("Previous month","Luna precedent\u0103")}
          ?disabled=${!i(-1)}
          @click=${()=>l(-1)}
        >
          ‹
        </button>
        <h2>
          ${o.toLocaleDateString(f,{month:"long",year:"numeric"})}
        </h2>
        <button
          aria-label=${e("Next month","Luna urm\u0103toare")}
          ?disabled=${!i(1)}
          @click=${()=>l(1)}
        >
          ›
        </button>
      </div>
      ${this.filterBar()}
      <p>
        ${e("Projections assume care happens on each planned date.","Estim\u0103rile presupun efectuarea activit\u0103\u021Bilor la datele programate.")}
      </p>
      ${this.busy?"\u2026":this.data.occurrences?u`
              <section class="week">
                ${Array.from({length:7},(p,h)=>u`<strong
                      >${new Date(2024,0,h+1).toLocaleDateString(f,{weekday:"short"})}</strong
                    >`)}
                ${Array.from({length:new Date(t,r,0).getDate()},(p,h)=>{let m=this.month+"-"+String(h+1).padStart(2,"0"),x=n.get(m)?.length;return u`<button
                      class=${x?"marked":""}
                      aria-pressed=${m===this.day}
                      aria-current=${m===this.data.today?"date":"false"}
                      aria-label=${m+" \xB7 "+(x||0)}
                      style=${h===0?"grid-column-start:"+((o.getDay()+6)%7+1):""}
                      @click=${()=>this.day=this.day===m?"":m}
                    >
                      ${h+1}<small>${x||""}</small>
                    </button>`})}
              </section>
              ${this.day?u`<button class="mint" @click=${()=>this.day=""}>
                    ${e("Show whole month","Arat\u0103 toat\u0103 luna")} ×
                  </button>`:c}
              ${d.length?c:u`<p>
                    ${e("No activities for this period.","Nicio activitate \xEEn aceast\u0103 perioad\u0103.")}
                  </p>`}
              ${d.map(([p,h])=>u`<section>
                    <strong>${p}</strong>
                    ${h.map(m=>u`<div class="row">
                          <button
                            class="link"
                            @click=${()=>this.open(m.plant_id)}
                          >
                            ${this.name(m.plant_id)}
                          </button>
                          <span class=${m.status}
                            >${this.label(m.activity)} ·
                            ${this.label(m.status)}</span
                          >
                        </div>`)}
                  </section>`)}
            `:c}`}overview(){let e=this.t,t=this.data,r=t.tasks.filter(n=>!this.plantById.get(n.plant_id)?.archived_at),o=r.filter(n=>["overdue","due_today"].includes(n.status)).sort((n,d)=>n.due_date.localeCompare(d.due_date)),i=o.length+t.done,l=o.some(n=>n.status==="overdue")?Kt:o.length?t.done?Y:Zt:Xt,f=r.filter(n=>n.status==="unconfigured").length;return u`${i?u`<div class="hero row">
            <div>
              <h2>${t.done} / ${i} ${e("done","efectuate")}</h2>
              <progress max=${i} value=${t.done}></progress>
            </div>
            <img src=${l} alt="Leafy" />
          </div>`:u`<h2>${e("No tasks due","Nu ai sarcini scadente")}</h2>`}
      ${f?u`<p>
            ${e("Activities needing setup","Activit\u0103\u021Bi de configurat")}:
            ${f}
          </p>`:c}
      <label
        >${e("Choose a plant to manage care","Alege o plant\u0103 pentru \xEEngrijire")}<select @change=${n=>this.open(n.target.value)}>
          <option value="">—</option>
          ${this.active.map(n=>u`<option value=${n.id}>${this.name(n.id)}</option>`)}
        </select></label
      >
      ${this.todayList(r,o)}`}render(){this.plantById=new Map((this.data?.plants||[]).map(r=>[r.id,r]));let e=this.t,t=this.data;return u`<fieldset ?disabled=${this.busy}>
      ${this.error?u`<p role="alert">${this.error}</p>`:c}
      ${t?this.draft?this.form():this.pid&&this.plant?u` <button @click=${()=>this.open()}>
                  ‹ ${this.label(this.tab)}
                </button>
                <div class="row">
                  <h2>${this.name(this.pid)}</h2>
                  <button
                    class="mint"
                    @click=${()=>{this.filters={plant_id:this.pid},this.tab="history",this.open(),this.load()}}
                  >
                    ${this.label("history")}
                  </button>
                </div>
                ${this.profilePicker()}${this.tasks.map(r=>this.task(r))}`:u` <div class="actions">
                  ${["today","calendar","profiles","history"].map(r=>u`<button
                        aria-pressed=${this.tab===r}
                        @click=${()=>{this.tab=r,this.filters={},this.day="",this.open(),this.load()}}
                      >
                        ${this.label(r)}
                      </button>`)}
                </div>
                ${this.tab==="today"?this.overview():this.tab==="calendar"?this.calendar():this.tab==="profiles"?u` <button
                            class="primary"
                            @click=${()=>this.draft={rules:{}}}
                          >
                            + ${e("New profile","Profil nou")}
                          </button>
                          ${t.profiles.map(r=>u`<section>
                                <strong>${r.name}</strong>
                                <div class="actions">
                                  <button @click=${()=>this.draft=r}>
                                    ${e("Edit","Editeaz\u0103")}</button
                                  ><button
                                    ?disabled=${t.plants.some(o=>o.profile_id===r.id)}
                                    @click=${()=>confirm(e("Delete profile?","\u0218tergi profilul?"))&&this.load({action:"profile_delete",profile_id:r.id})}
                                  >
                                    ${e("Delete","\u0218terge")}
                                  </button>
                                </div>
                              </section>`)}`:u` ${this.filterBar()}
                          ${!this.busy&&!this.error&&!t.history.length?u`<p>
                                ${e("No care recorded yet","Nicio activitate \xEEnregistrat\u0103")}
                              </p>`:c}
                          ${t.history.map(r=>u`<section>
                                <strong
                                  >${r.name} · ${this.label(r.activity)}</strong
                                >
                                <p>
                                  ${r.effective_date} · ${r.room||"\u2014"} ·
                                  ${this.label(r.action)}
                                  ${r.postponed_to?"\u2192 "+r.postponed_to:""}
                                </p>
                              </section>`)}
                          <div class="actions">
                            ${this.offset||t.more?u`<span
                                  >${this.offset+1} –
                                  ${this.offset+t.history.length}</span
                                >`:c}
                            ${this.offset?u`<button
                                  @click=${()=>this.load(null,this.offset-100)}
                                >
                                  ←
                                </button>`:c}${t.more?u`<button
                                  @click=${()=>this.load(null,this.offset+100)}
                                >
                                  →
                                </button>`:c}
                          </div>`}`:"\u2026"}
    </fieldset>`}static{this.styles=[ee,N`
      :host {
        display: block;
        height: auto;
        overflow: visible;
        max-width: 780px;
        margin: auto;
        background: inherit;
        color: inherit;
        --bg: inherit;
        --surface: inherit;
        --ink: inherit;
        --muted: inherit;
        --line: inherit;
        --accent: inherit;
        --on-accent: inherit;
        --mint: inherit;
      }
      fieldset {
        margin: 0;
        padding: 0;
        border: 0;
        min-width: 0;
      }
      section,
      .hero {
        background: var(--surface);
        padding: 16px;
        border: 1px solid var(--line);
        border-radius: 20px;
        margin: 14px 0;
        overflow-wrap: anywhere;
      }
      .mint,
      .hero {
        background: var(--mint);
      }
      .hero img {
        width: 32%;
        max-width: 166px;
      }
      progress {
        width: 100%;
        accent-color: var(--accent);
      }
      .actions,
      .row {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
        margin: 10px 0;
      }
      .actions button {
        padding: 9px 11px;
      }
      .link {
        padding: 0;
        color: var(--accent);
      }
      img {
        border-radius: 14px;
        object-fit: cover;
      }
      @media (max-width: 480px) {
        .filters {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .week {
          gap: 2px;
          padding: 5px;
        }
        .week strong {
          font-size: 11px;
        }
        .actions button {
          padding: 9px 8px;
        }
        .task-title .link {
          flex-wrap: wrap;
          justify-content: start;
        }
      }
      .overdue {
        color: light-dark(#a11d23, #ff9088);
      }
      input:not([type="checkbox"]) {
        background: var(--surface);
        padding: 10px;
        border: 1px solid var(--line);
        border-radius: 12px;
        width: 100%;
        display: block;
      }
      label {
        display: block;
        margin: 10px 0;
        font-size: 14px;
      }
      .filters {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr));
        gap: 8px;
      }
      .filters label {
        margin: 0;
        min-width: 0;
      }
      .filters select {
        padding-inline: 10px;
      }
      .task-title {
        flex: 1;
        min-width: 145px;
      }
      .task-title .link {
        margin: 0 0 8px;
        text-align: left;
      }
      .task {
        padding: 10px 16px;
      }
      .task .row {
        gap: 14px;
      }
      .selection {
        margin: 12px 0;
      }
      input[type="checkbox"] {
        accent-color: var(--accent);
        height: 21px;
        width: 21px;
        vertical-align: middle;
      }
      .counts span {
        padding: 8px 14px;
        font-size: 14px;
        font-weight: 650;
        border-radius: 20px;
        color: #242c33;
      }
      .watering {
        background: #dceeff;
      }
      .fertilizing {
        background: #ffe1cf;
      }
      .misting {
        background: #e8e2fa;
      }
      .cleaning {
        background: #ddf5e5;
      }
      .repotting {
        background: #ffe8a9;
      }
      .week {
        display: grid;
        grid-template-columns: repeat(7, minmax(0, 1fr));
        text-align: center;
        gap: 5px;
        padding: 10px;
      }
      .week strong {
        font-size: 13px;
        color: var(--muted);
      }
      .week button {
        min-width: 0;
        flex-direction: column;
        gap: 0;
        min-height: 54px;
        padding: 4px;
        border-radius: 12px;
      }
      .week .marked {
        background: var(--mint);
      }
      .week button[aria-current="date"] {
        box-shadow: inset 0 0 0 2px var(--accent);
      }
      .week button[aria-pressed="true"] {
        background: var(--accent);
        color: var(--on-accent);
      }
      .week small {
        font-size: 11px;
        color: inherit;
      }
      .months {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(64px, 1fr));
        gap: 6px;
      }
      .actions input:not([type="checkbox"]) {
        width: auto;
        max-width: 160px;
      }
    `]}};customElements.define("lr-care",nt);var A=Uint8Array,H=Uint16Array,xt=Int32Array,gt=new A([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),vt=new A([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),Jt=new A([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),oa=function(s,a){for(var e=new H(31),t=0;t<31;++t)e[t]=a+=1<<s[t-1];for(var r=new xt(e[30]),t=1;t<30;++t)for(var o=e[t];o<e[t+1];++o)r[o]=o-e[t]<<5|t;return{b:e,r}},sa=oa(gt,2),Ta=sa.b,ut=sa.r;Ta[28]=258,ut[258]=28;var ia=oa(vt,0),io=ia.b,Yt=ia.r,pt=new H(32768);for(w=0;w<32768;++w)X=(w&43690)>>1|(w&21845)<<1,X=(X&52428)>>2|(X&13107)<<2,X=(X&61680)>>4|(X&3855)<<4,pt[w]=((X&65280)>>8|(X&255)<<8)>>1;var X,w,ke=(function(s,a,e){for(var t=s.length,r=0,o=new H(a);r<t;++r)s[r]&&++o[s[r]-1];var i=new H(a);for(r=1;r<a;++r)i[r]=i[r-1]+o[r-1]<<1;var l;if(e){l=new H(1<<a);var f=15-a;for(r=0;r<t;++r)if(s[r])for(var n=r<<4|s[r],d=a-s[r],p=i[s[r]-1]++<<d,h=p|(1<<d)-1;p<=h;++p)l[pt[p]>>f]=n}else for(l=new H(t),r=0;r<t;++r)s[r]&&(l[r]=pt[i[s[r]-1]++]>>15-s[r]);return l}),se=new A(288);for(w=0;w<144;++w)se[w]=8;var w;for(w=144;w<256;++w)se[w]=9;var w;for(w=256;w<280;++w)se[w]=7;var w;for(w=280;w<288;++w)se[w]=8;var w,Le=new A(32);for(w=0;w<32;++w)Le[w]=5;var w,Ua=ke(se,9,0);var Ea=ke(Le,5,0);var la=function(s){return(s+7)/8|0},yt=function(s,a,e){return(a==null||a<0)&&(a=0),(e==null||e>s.length)&&(e=s.length),new A(s.subarray(a,e))};var qa=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],V=function(s,a,e){var t=new Error(a||qa[s]);if(t.code=s,Error.captureStackTrace&&Error.captureStackTrace(t,V),!e)throw t;return t};var K=function(s,a,e){e<<=a&7;var t=a/8|0;s[t]|=e,s[t+1]|=e>>8},$e=function(s,a,e){e<<=a&7;var t=a/8|0;s[t]|=e,s[t+1]|=e>>8,s[t+2]|=e>>16},ft=function(s,a){for(var e=[],t=0;t<s.length;++t)s[t]&&e.push({s:t,f:s[t]});var r=e.length,o=e.slice();if(!r)return{t:ue,l:0};if(r==1){var i=new A(e[0].s+1);return i[e[0].s]=1,{t:i,l:1}}e.sort(function(F,L){return F.f-L.f}),e.push({s:-1,f:25001});var l=e[0],f=e[1],n=0,d=1,p=2;for(e[0]={s:-1,f:l.f+f.f,l,r:f};d!=r-1;)l=e[e[n].f<e[p].f?n++:p++],f=e[n!=d&&e[n].f<e[p].f?n++:p++],e[d++]={s:-1,f:l.f+f.f,l,r:f};for(var h=o[0].s,t=1;t<r;++t)o[t].s>h&&(h=o[t].s);var m=new H(h+1),x=mt(e[d-1],m,0);if(x>a){var t=0,y=0,g=x-a,P=1<<g;for(o.sort(function(L,S){return m[S.s]-m[L.s]||L.f-S.f});t<r;++t){var B=o[t].s;if(m[B]>a)y+=P-(1<<x-m[B]),m[B]=a;else break}for(y>>=g;y>0;){var q=o[t].s;m[q]<a?y-=1<<a-m[q]++-1:++t}for(;t>=0&&y;--t){var $=o[t].s;m[$]==a&&(--m[$],++y)}x=a}return{t:new A(m),l:x}},mt=function(s,a,e){return s.s==-1?Math.max(mt(s.l,a,e+1),mt(s.r,a,e+1)):a[s.s]=e},ea=function(s){for(var a=s.length;a&&!s[--a];);for(var e=new H(++a),t=0,r=s[0],o=1,i=function(f){e[t++]=f},l=1;l<=a;++l)if(s[l]==r&&l!=a)++o;else{if(!r&&o>2){for(;o>138;o-=138)i(32754);o>2&&(i(o>10?o-11<<5|28690:o-3<<5|12305),o=0)}else if(o>3){for(i(r),--o;o>6;o-=6)i(8304);o>2&&(i(o-3<<5|8208),o=0)}for(;o--;)i(r);o=1,r=s[l]}return{c:e.subarray(0,t),n:a}},Se=function(s,a){for(var e=0,t=0;t<a.length;++t)e+=s[t]*a[t];return e},na=function(s,a,e){var t=e.length,r=la(a+2);s[r]=t&255,s[r+1]=t>>8,s[r+2]=s[r]^255,s[r+3]=s[r+1]^255;for(var o=0;o<t;++o)s[r+o+4]=e[o];return(r+4+t)*8},ta=function(s,a,e,t,r,o,i,l,f,n,d){K(a,d++,e),++r[256];for(var p=ft(r,15),h=p.t,m=p.l,x=ft(o,15),y=x.t,g=x.l,P=ea(h),B=P.c,q=P.n,$=ea(y),F=$.c,L=$.n,S=new H(19),b=0;b<B.length;++b)++S[B[b]&31];for(var b=0;b<F.length;++b)++S[F[b]&31];for(var v=ft(S,7),C=v.t,W=v.l,_=19;_>4&&!C[Jt[_-1]];--_);var T=n+5<<3,M=Se(r,se)+Se(o,Le)+i,U=Se(r,h)+Se(o,y)+i+14+3*_+Se(S,C)+2*S[16]+3*S[17]+7*S[18];if(f>=0&&T<=M&&T<=U)return na(a,d,s.subarray(f,f+n));var E,k,O,G;if(K(a,d,1+(U<M)),d+=2,U<M){E=ke(h,m,0),k=h,O=ke(y,g,0),G=y;var he=ke(C,W,0);K(a,d,q-257),K(a,d+5,L-1),K(a,d+10,_-4),d+=14;for(var b=0;b<_;++b)K(a,d+3*b,C[Jt[b]]);d+=3*_;for(var Q=[B,F],ce=0;ce<2;++ce)for(var ie=Q[ce],b=0;b<ie.length;++b){var j=ie[b]&31;K(a,d,he[j]),d+=C[j],j>15&&(K(a,d,ie[b]>>5&127),d+=ie[b]>>12)}}else E=Ua,k=se,O=Ea,G=Le;for(var b=0;b<l;++b){var R=t[b];if(R>255){var j=R>>18&31;$e(a,d,E[j+257]),d+=k[j+257],j>7&&(K(a,d,R>>23&31),d+=gt[j]);var le=R&31;$e(a,d,O[le]),d+=G[le],le>3&&($e(a,d,R>>5&8191),d+=vt[le])}else $e(a,d,E[R]),d+=k[R]}return $e(a,d,E[256]),d+k[256]},Oa=new xt([65540,131080,131088,131104,262176,1048704,1048832,2114560,2117632]),ue=new A(0),Ha=function(s,a,e,t,r,o){var i=o.z||s.length,l=new A(t+i+5*(1+Math.ceil(i/7e3))+r),f=l.subarray(t,l.length-r),n=o.l,d=(o.r||0)&7;if(a){d&&(f[0]=o.r>>3);for(var p=Oa[a-1],h=p>>13,m=p&8191,x=(1<<e)-1,y=o.p||new H(32768),g=o.h||new H(x+1),P=Math.ceil(e/3),B=2*P,q=function(Ue){return(s[Ue]^s[Ue+1]<<P^s[Ue+2]<<B)&x},$=new xt(25e3),F=new H(288),L=new H(32),S=0,b=0,v=o.i||0,C=0,W=o.w||0,_=0;v+2<i;++v){var T=q(v),M=v&32767,U=g[T];if(y[M]=U,g[T]=M,W<=v){var E=i-v;if((S>7e3||C>24576)&&(E>423||!n)){d=ta(s,f,0,$,F,L,b,C,_,v-_,d),C=S=b=0,_=v;for(var k=0;k<286;++k)F[k]=0;for(var k=0;k<30;++k)L[k]=0}var O=2,G=0,he=m,Q=M-U&32767;if(E>2&&T==q(v-Q))for(var ce=Math.min(h,E)-1,ie=Math.min(32767,v),j=Math.min(258,E);Q<=ie&&--he&&M!=U;){if(s[v+O]==s[v+O-Q]){for(var R=0;R<j&&s[v+R]==s[v+R-Q];++R);if(R>O){if(O=R,G=Q,R>ce)break;for(var le=Math.min(Q,R-2),kt=0,k=0;k<le;++k){var ze=v-Q+k&32767,ha=y[ze],Mt=ze-ha&32767;Mt>kt&&(kt=Mt,U=ze)}}}M=U,U=y[M],Q+=M-U&32767}if(G){$[C++]=268435456|ut[O]<<18|Yt[G];var At=ut[O]&31,Pt=Yt[G]&31;b+=gt[At]+vt[Pt],++F[257+At],++L[Pt],W=v+O,++S}else $[C++]=s[v],++F[s[v]]}}for(v=Math.max(v,W);v<i;++v)$[C++]=s[v],++F[s[v]];d=ta(s,f,n,$,F,L,b,C,_,v-_,d),n||(o.r=d&7|f[d/8|0]<<3,d-=7,o.h=g,o.p=y,o.i=v,o.w=W)}else{for(var v=o.w||0;v<i+n;v+=65535){var Te=v+65535;Te>=i&&(f[d/8|0]=n,Te=i),d=na(f,d+1,s.subarray(v,Te))}o.i=i}return yt(l,0,t+la(d)+r)},Qa=(function(){for(var s=new Int32Array(256),a=0;a<256;++a){for(var e=a,t=9;--t;)e=(e&1&&-306674912)^e>>>1;s[a]=e}return s})(),Ia=function(){var s=-1;return{p:function(a){for(var e=s,t=0;t<a.length;++t)e=Qa[e&255^a[t]]^e>>>8;s=e},d:function(){return~s}}};var Na=function(s,a,e,t,r){if(!r&&(r={l:1},a.dictionary)){var o=a.dictionary.subarray(-32768),i=new A(o.length+s.length);i.set(o),i.set(s,o.length),s=i,r.w=o.length}return Ha(s,a.level==null?6:a.level,a.mem==null?r.l?Math.ceil(Math.max(8,Math.min(13,Math.log(s.length)))*1.5):20:12+a.mem,e,t,r)},fa=function(s,a){var e={};for(var t in s)e[t]=s[t];for(var t in a)e[t]=a[t];return e};var pe=function(s,a){return s[a]|s[a+1]<<8},me=function(s,a){return(s[a]|s[a+1]<<8|s[a+2]<<16|s[a+3]<<24)>>>0},dt=function(s,a){return me(s,a)+me(s,a+4)*4294967296},D=function(s,a,e){for(;e;++a)s[a]=e,e>>>=8};function Wa(s,a){return Na(s,a||{},0,0)}var da=function(s,a,e,t){for(var r in s){var o=s[r],i=a+r,l=t;Array.isArray(o)&&(l=fa(t,o[1]),o=o[0]),o instanceof A?e[i]=[o,l]:(e[i+="/"]=[new A(0),l],da(o,i,e,t))}},aa=typeof TextEncoder<"u"&&new TextEncoder,ht=typeof TextDecoder<"u"&&new TextDecoder,Ga=0;try{ht.decode(ue,{stream:!0}),Ga=1}catch{}var ja=function(s){for(var a="",e=0;;){var t=s[e++],r=(t>127)+(t>223)+(t>239);if(e+r>s.length)return{s:a,r:yt(s,e-1)};r?r==3?(t=((t&15)<<18|(s[e++]&63)<<12|(s[e++]&63)<<6|s[e++]&63)-65536,a+=String.fromCharCode(55296|t>>10,56320|t&1023)):r&1?a+=String.fromCharCode((t&31)<<6|s[e++]&63):a+=String.fromCharCode((t&15)<<12|(s[e++]&63)<<6|s[e++]&63):a+=String.fromCharCode(t)}};function Re(s,a){if(a){for(var e=new A(s.length),t=0;t<s.length;++t)e[t]=s.charCodeAt(t);return e}if(aa)return aa.encode(s);for(var r=s.length,o=new A(s.length+(s.length>>1)),i=0,l=function(d){o[i++]=d},t=0;t<r;++t){if(i+5>o.length){var f=new A(i+8+(r-t<<1));f.set(o),o=f}var n=s.charCodeAt(t);n<128||a?l(n):n<2048?(l(192|n>>6),l(128|n&63)):n>55295&&n<57344?(n=65536+(n&1047552)|s.charCodeAt(++t)&1023,l(240|n>>18),l(128|n>>12&63),l(128|n>>6&63),l(128|n&63)):(l(224|n>>12),l(128|n>>6&63),l(128|n&63))}return yt(o,0,i)}function bt(s,a){if(a){for(var e="",t=0;t<s.length;t+=16384)e+=String.fromCharCode.apply(null,s.subarray(t,t+16384));return e}else{if(ht)return ht.decode(s);var r=ja(s),o=r.s,e=r.r;return e.length&&V(8),o}}var Va=function(s,a){for(;pe(s,a)!=1;a+=4+pe(s,a+2));return[dt(s,a+12),dt(s,a+4),dt(s,a+20)]},ct=function(s){var a=0;if(s)for(var e in s){var t=s[e].length;t>65535&&V(9),a+=t+4}return a},ra=function(s,a,e,t,r,o,i,l){var f=t.length,n=e.extra,d=l&&l.length,p=ct(n);D(s,a,i!=null?33639248:67324752),a+=4,i!=null&&(s[a++]=20,s[a++]=e.os),s[a]=20,a+=2,s[a++]=e.flag<<1|(o<0&&8),s[a++]=r&&8,s[a++]=e.compression&255,s[a++]=e.compression>>8;var h=new Date(e.mtime==null?Date.now():e.mtime),m=h.getFullYear()-1980;if((m<0||m>119)&&V(10),D(s,a,m<<25|h.getMonth()+1<<21|h.getDate()<<16|h.getHours()<<11|h.getMinutes()<<5|h.getSeconds()>>1),a+=4,o!=-1&&(D(s,a,e.crc),D(s,a+4,o<0?-o-2:o),D(s,a+8,e.size)),D(s,a+12,f),D(s,a+14,p),a+=16,i!=null&&(D(s,a,d),D(s,a+6,e.attrs),D(s,a+10,i),a+=14),s.set(t,a),a+=f,p)for(var x in n){var y=n[x],g=y.length;D(s,a,+x),D(s,a+2,g),s.set(y,a+4),a+=4+g}return d&&(s.set(l,a),a+=d),a},Za=function(s,a,e,t,r){D(s,a,101010256),D(s,a+8,e),D(s,a+10,e),D(s,a+12,t),D(s,a+16,r)};function ua(s,a){a||(a={});var e={},t=[];da(s,"",e,a);var r=0,o=0;for(var i in e){var l=e[i],f=l[0],n=l[1],d=n.level==0?0:8,p=Re(i),h=p.length,m=n.comment,x=m&&Re(m),y=x&&x.length,g=ct(n.extra);h>65535&&V(11);var P=d?Wa(f,n):f,B=P.length,q=Ia();q.p(f),t.push(fa(n,{size:f.length,crc:q.d(),c:P,f:p,m:x,u:h!=i.length||x&&m.length!=y,o:r,compression:d})),r+=30+h+g+B,o+=76+2*(h+g)+(y||0)+B}for(var $=new A(o+22),F=r,L=o-r,S=0;S<t.length;++S){var p=t[S];ra($,p.o,p,p.f,p.u,p.c.length);var b=30+p.f.length+ct(p.extra);$.set(p.c,p.o+b),ra($,r,p,p.f,p.u,p.c.length,p.o,p.m),r+=16+b+(p.m?p.m.length:0)}return Za($,r,t.length,L,F),$}var Xa=(function(){function s(){}return s.prototype.push=function(a,e){this.ondata(null,a,e)},s.compression=0,s})();var pa=(function(){function s(a){this.onfile=a,this.k=[],this.o={0:Xa},this.p=ue}return s.prototype.push=function(a,e){var t=this;if(this.onfile||V(5),this.p||V(4),this.c>0){var r=Math.min(this.c,a.length),o=a.subarray(0,r);if(this.c-=r,this.d?this.d.push(o,!this.c):this.k[0].push(o),a=a.subarray(r),a.length)return this.push(a,e)}else{var i=0,l=0,f=void 0,n=void 0;this.p.length?a.length?(n=new A(this.p.length+a.length),n.set(this.p),n.set(a,this.p.length)):n=this.p:n=a;for(var d=n.length,p=this.c,h=p&&this.d,m=function(){var P,B=me(n,l);if(B==67324752){i=1,f=l,x.d=null,x.c=0;var q=pe(n,l+6),$=pe(n,l+8),F=q&2048,L=q&8,S=pe(n,l+26),b=pe(n,l+28);if(d>l+30+S+b){var v=[];x.k.unshift(v),i=2;var C=me(n,l+18),W=me(n,l+22),_=bt(n.subarray(l+30,l+=30+S),!F);C==4294967295?(P=L?[-2]:Va(n,l),C=P[0],W=P[1]):L&&(C=-1),l+=b,x.c=C;var T,M={name:_,compression:$,start:function(){if(M.ondata||V(5),!C)M.ondata(null,ue,!0);else{var U=t.o[$];U||M.ondata(V(14,"unknown compression type "+$,1),null,!1),T=C<0?new U(_):new U(_,C,W),T.ondata=function(G,he,Q){M.ondata(G,he,Q)};for(var E=0,k=v;E<k.length;E++){var O=k[E];T.push(O,!1)}t.k[0]==v&&t.c?t.d=T:T.push(ue,!0)}},terminate:function(){T&&T.terminate&&T.terminate()}};C>=0&&(M.size=C,M.originalSize=W),x.onfile(M)}return"break"}else if(p){if(B==134695760)return f=l+=12+(p==-2&&8),i=3,x.c=0,"break";if(B==33639248)return f=l-=4,i=3,x.c=0,"break"}},x=this;l<d-4;++l){var y=m();if(y==="break")break}if(this.p=ue,p<0){var g=i?n.subarray(0,f-12-(p==-2&&8)-(me(n,f-16)==134695760&&4)):n.subarray(0,l);h?h.push(g,!!i):this.k[+(i==2)].push(g)}if(i&2)return this.push(n.subarray(l),e);this.p=n.subarray(l)}e&&(this.c&&V(13),this.p=null)},s.prototype.register=function(a){this.o[a.compression]=a},s})();var ma=128*1024*1024,wt=25e5;function Ka(s){let a=new Map,e=s.length;return new pa(r=>{let o=r.name;if(r.compression!==0||a.has(o)||r.size===void 0||r.size>e||(o==="leafroster.json"?r.size>wt:!/^photos\/[a-f0-9-]{36}\.jpg$/.test(o)||r.size>3*1024*1024)||a.size>=10001)throw Error("Invalid LeafRoster ZIP");e-=r.size;let i=new Uint8Array(r.size);a.set(o,i);let l=0;r.ondata=(f,n,d)=>{if(f)throw f;if(i.set(n,l),l+=n.length,d&&l!==r.size)throw Error("Incomplete file")},r.start()}).push(s,!0),a}function Ja(s){let a="";for(let e=0;e<s.length;e+=16384)a+=String.fromCharCode(...s.subarray(e,e+16384));return btoa(a)}var Ct=class extends z{constructor(){super(...arguments);this.ro=!1;this.busy=!1;this.message="";this.error="";this.report=null;this.files=new Map;this.t=(e,t)=>this.ro?t:e;this.call=(e,t={})=>this.hass.callWS({type:"leafroster/"+e,...t})}static{this.properties={hass:{attribute:!1},ro:{type:Boolean},busy:{},message:{},report:{state:!0},error:{}}}async run(e){if(!this.busy){this.busy=!0,this.error=this.message="";try{await e()}catch(t){this.error=t.message||String(t),this.message=""}finally{this.busy=!1}}}async download(e){let{data:t}=await this.call("export");e||(t.photos=[]);let r=Re(JSON.stringify(t));if(r.length>wt)throw Error(this.t("Collection exceeds 2.5 MB","Colec\u021Bia dep\u0103\u0219e\u0219te 2,5 MB"));let o={"leafroster.json":r},i=r.length;for(let[d,p]of t.photos.entries()){this.message=this.t("Photo","Fotografie")+" "+(d+1)+" / "+t.photos.length;let h=await this.call("export/photo",{photo_id:p.id}),m=Uint8Array.from(atob(h.data),x=>x.charCodeAt(0));if(i+=m.length+256,i>ma)throw Error(this.t("Archive exceeds 128 MiB","Arhiva dep\u0103\u0219e\u0219te 128 MiB"));o["photos/"+p.id+".jpg"]=m}let l=e?ua(o,{level:0}):r,f=URL.createObjectURL(new Blob([new Uint8Array(l)],{type:e?"application/zip":"application/json"})),n=document.createElement("a");n.href=f,n.download="leafroster-"+new Date().toISOString().slice(0,10)+(e?".zip":".json"),n.click(),setTimeout(()=>URL.revokeObjectURL(f),3e4),this.message=this.t("Export ready","Export preg\u0103tit")}async preview(e){this.report=null,this.files.clear();let t=e.name.toLowerCase().endsWith(".zip");if(e.size>(t?ma:wt))throw Error(this.t("File too large","Fi\u0219ier prea mare"));let r=new Uint8Array(await e.arrayBuffer());t&&(this.files=Ka(r));let o=t?this.files.get("leafroster.json"):r;if(!o)throw Error("Missing leafroster.json");let i=JSON.parse(bt(o));if(!Array.isArray(i.photos)||i.photos.some(l=>!this.files.has("photos/"+l.id+".jpg"))||this.files.size!==(t?1:0)+i.photos.length)throw Error(this.t("Photo index mismatch","Index foto incorect"));this.data=i,this.report=await this.call("import/preview",{data:i})}async apply(){let e=await this.call("import/apply",{data:this.data});this.dispatchEvent(new CustomEvent("changed"));let t=0;for(let r of this.data.photos)this.message=this.t("Photo","Fotografie")+" "+ ++t+" / "+this.data.photos.length,await this.call("import/photo",{photo_id:r.id,data:Ja(this.files.get("photos/"+r.id+".jpg"))});this.message=this.t("Import complete","Import finalizat")+" \xB7 "+this.summary(e),this.report=null,this.files.clear(),this.dispatchEvent(new CustomEvent("changed"))}summary(e){return this.t("New plants","Plante noi")+": "+e.added+" \xB7 "+this.t("Skipped","Omise")+": "+e.skipped}render(){let e=this.t;return u`<h1>${e("Settings","Set\u0103ri")}</h1>
      <p>LeafRoster · 1.1.0</p>
      <fieldset ?disabled=${this.busy}>
        <h2>Export</h2>
        <p>
          ${e("Save the collection locally. Keep this file private.","Salveaz\u0103 colec\u021Bia local. P\u0103streaz\u0103 fi\u0219ierul privat.")}
        </p>
        <button @click=${()=>this.run(()=>this.download(!1))}>
          JSON · ${e("Without photos","F\u0103r\u0103 fotografii")}
        </button>
        <button @click=${()=>this.run(()=>this.download(!0))}>
          ZIP · ${e("With photos","Cu fotografii")}
        </button>
        <h2>Import</h2>
        <p>
          ${e("Choose a LeafRoster file. JSON up to 2.5 MB or ZIP up to 128 MiB. Photos transfer after the records. Retry the same file if interrupted.","Alege un fi\u0219ier LeafRoster. JSON p\xE2n\u0103 la 2,5 MB sau ZIP p\xE2n\u0103 la 128 MiB. Fotografiile se transfer\u0103 dup\u0103 date. Reia cu acela\u0219i fi\u0219ier dac\u0103 transferul se \xEEntrerupe.")}
        </p>
        <input
          type="file"
          accept=".json,.zip"
          @change=${t=>{let r=t.target.files[0];t.target.value="",r&&this.run(()=>this.preview(r))}}
        />
        ${this.report?u`<h3>${this.summary(this.report)}</h3>
              <p>${this.data.photos.length} ${e("photos","fotografii")}</p>
              ${this.report.warnings.map(t=>u`<p>${t}</p>`)}
              <button
                class="primary"
                @click=${()=>this.run(()=>this.apply())}
              >
                ${e("Confirm import","Confirm\u0103 importul")}</button
              ><button
                @click=${()=>{this.report=null,this.files.clear()}}
              >
                ${e("Cancel","Anuleaz\u0103")}
              </button>`:c}
      </fieldset>
      <p role="status">${this.message}</p>
      ${this.error?u`<p role="alert">${this.error}</p>`:c}`}static{this.styles=[ee,N`
      :host {
        height: auto;
        overflow: visible;
        color: inherit;
        background: inherit;
        --bg: inherit;
        --surface: inherit;
        --ink: inherit;
        --accent: inherit;
        --mint: inherit;
        --on-accent: inherit;
        --muted: inherit;
        --line: inherit;
      }
      fieldset {
        min-width: 0;
        background: var(--surface);
        border: 1px solid var(--line);
        border-radius: 20px;
        padding: 20px;
      }
      button {
        background: var(--mint);
        margin: 10px 0;
      }
      input {
        max-width: 100%;
      }
    `]}};customElements.define("lr-transfer",Ct);var $t=class extends z{constructor(){super(...arguments);this.ro=!1;this.targets={};this.zone="";this.busy=!1;this.notice="";this.failed=!1;this.dirty=!1}static{this.properties={hass:{attribute:!1},ro:{type:Boolean},cfg:{state:!0},busy:{state:!0},notice:{state:!0}}}t(e,t){return this.ro?t:e}firstUpdated(){this.request("get")}async request(e){if(!this.busy){this.busy=!0,this.notice="",this.failed=!1;try{let t=await this.hass.callWS({type:"leafroster/reminders",action:e,...e==="get"?{}:{settings:this.cfg}});e==="test"?(this.failed=!!t.failed.length,this.notice=this.failed?this.t("Failed: ","Livrare e\u0219uat\u0103: ")+t.failed.join(", "):this.t("Test sent.","Test trimis.")):(this.cfg=t.settings,this.targets=t.targets,this.zone=t.timezone,this.dirty=!1,e==="save"&&(this.notice=this.t("Notifications saved.","Notific\u0103ri salvate.")))}catch{this.failed=!0,this.notice=this.t("Could not complete the request. Check the destinations and try again.","Verific\u0103 destina\u021Biile \u0219i \xEEncearc\u0103 din nou.")}finally{this.busy=!1}}}change(e){this.cfg={...this.cfg,...e},this.notice="",this.dirty=!0}toggle(e,t,r){let o=new Set(this.cfg[e]);return u`<label class="choice"
      ><input
        type="checkbox"
        .checked=${o.has(t)}
        @change=${i=>{i.target.checked?o.add(t):o.delete(t),this.change({[e]:Array.from(o)})}}
      />${r}</label
    >`}render(){let e=this.t.bind(this),t=this.cfg;if(!t)return u`<p role="status">
          ${this.notice||e("Loading notifications\u2026","Se \xEEncarc\u0103 notific\u0103rile\u2026")}
        </p>
        ${this.failed?u`<button @click=${()=>this.request("get")}>
              ${e("Retry","Re\xEEncearc\u0103")}
            </button>`:c}`;let r=[...new Set([...Object.keys(this.targets),...t.targets])],o=!t.time||!t.evening_time||t.evening&&t.evening_time<=t.time?e("Choose a later evening time.","Alege o or\u0103 de sear\u0103 dup\u0103 prima alert\u0103."):t.targets.some(i=>!this.targets[i])?e("Remove unavailable destinations.","Deselecteaz\u0103 destina\u021Biile indisponibile."):t.enabled&&(!t.targets.length||!t.activities.length||!t.days.length)?e("Select a destination, day and activity.","Alege cel pu\u021Bin o destina\u021Bie, o zi \u0219i o activitate."):"";return u`<fieldset ?disabled=${this.busy}>
      <div class="intro">
        <img src=${Y} alt="" />
        <div>
          <h2>${e("Notifications","Notific\u0103ri")}</h2>
          <small
            >${e("One summary for due and overdue care. Quiet when there\u2019s nothing to do.","Un rezumat pentru azi \u0219i restan\u021Be. F\u0103r\u0103 mesaje c\xE2nd nu ai nimic de f\u0103cut.")}</small
          >
        </div>
      </div>
      <label class="choice"
        ><input
          type="checkbox"
          .checked=${t.enabled}
          @change=${()=>this.change({enabled:!t.enabled})}
        />${e("Enable notifications","Activeaz\u0103 notific\u0103rile")}</label
      >
      <h3>${e("Destinations","Destina\u021Bii")}</h3>
      <div class="choices">
        ${r.map(i=>this.toggle("targets",i,i==="persistent_notification.create"?e("Home Assistant inbox","Notific\u0103ri persistente HA"):this.targets[i]||i+e(" (unavailable)"," (indisponibil)")))}
      </div>
      <small
        >${e("Add phones, Telegram or email in Home Assistant. Tests go to all selected destinations, even when reminders are off.","Adaug\u0103 telefoane, Telegram sau email \xEEn Home Assistant. Testul ajunge la toate destina\u021Biile bifate, chiar dac\u0103 notific\u0103rile sunt oprite.")}</small
      >
      <h3>${e("Schedule","Program")} · ${this.zone}</h3>
      <div class="choices days">
        ${(this.ro?["Lu","Ma","Mi","Jo","Vi","S\xE2","Du"]:["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]).map((i,l)=>this.toggle("days",l,i))}
      </div>
      <div class="times">
        <label
          >${e("Daily summary","Rezumat zilnic")}<input
            type="time"
            .value=${t.time}
            @change=${i=>this.change({time:i.target.value})}
        /></label>
        <label class="choice"
          ><input
            type="checkbox"
            .checked=${t.evening}
            @change=${()=>this.change({evening:!t.evening})}
          />${e("Evening reminder","Reminder de sear\u0103")}</label
        >
        ${t.evening?u`<label
              >${e("Remaining tasks","Activit\u0103\u021Bi r\u0103mase")}<input
                type="time"
                .value=${t.evening_time}
                @change=${i=>this.change({evening_time:i.target.value})}
            /></label>`:c}
      </div>
      <h3>${e("Activities","Activit\u0103\u021Bi")}</h3>
      <div class="choices">
        ${Object.entries({watering:e("Water","Udare"),fertilizing:e("Fertilize","Fertilizare"),misting:e("Mist","Pulverizare"),cleaning:e("Clean leaves","Cur\u0103\u021Bare frunze"),repotting:e("Repot","Replantare")}).map(([i,l])=>this.toggle("activities",i,l))}
      </div>
      ${t.activities.includes("repotting")?u`<label
              >${e("Repotting notice","Alert\u0103 \xEEnainte de replantare")}
              <select
                @change=${i=>this.change({advance:Number(i.target.value)})}
              >
                ${[0,7,14,30].map(i=>u`<option value=${i} .selected=${i===t.advance}>
                      ${i?i+e(" days before"," zile \xEEnainte"):e("Off","Oprit\u0103")}
                    </option>`)}
              </select></label
            >
            ${t.advance?u`<small
                  >${e("Only on the exact date if that weekday is selected.","Doar la data exact\u0103, dac\u0103 ziua s\u0103pt\u0103m\xE2nii este bifat\u0103.")}</small
                >`:c}`:c}
      <div class="actions">
        <button
          class="primary"
          ?disabled=${!!o||!this.dirty}
          @click=${()=>this.request("save")}
        >
          ${e("Save","Salveaz\u0103")}
        </button>
        <button
          ?disabled=${!!o||!t.targets.length}
          @click=${()=>this.request("test")}
        >
          ${e("Send test notification","Trimite notificare de test")}
        </button>
      </div>
      <div role="status">${o||this.notice}</div>
    </fieldset>`}static{this.styles=[ee,N`
      :host {
        height: auto;
        overflow: visible;
        color: inherit;
        background: inherit;
        --bg: inherit;
        --surface: inherit;
        --ink: inherit;
        --accent: inherit;
        --mint: inherit;
        --on-accent: inherit;
        --muted: inherit;
        --line: inherit;
      }
      fieldset {
        margin: 18px 0;
        padding: clamp(14px, 3cqw, 28px);
        border: 1px solid var(--line);
        border-radius: 24px;
        background: var(--surface);
        min-width: 0;
      }
      .intro,
      .choices,
      .times,
      .actions,
      .choice {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .intro {
        margin-bottom: 14px;
      }
      .intro img {
        width: 64px;
      }
      h2 {
        margin: 0;
      }
      h3 {
        margin: 20px 0 10px;
        font-size: 16px;
      }
      .choices,
      .times,
      .actions {
        flex-wrap: wrap;
        margin: 10px 0;
        gap: 8px;
      }
      .choice {
        background: var(--bg);
        border-radius: 15px;
        min-height: 44px;
        padding: 8px 12px;
        width: fit-content;
        overflow-wrap: anywhere;
        cursor: pointer;
      }
      .choice:has(:checked) {
        background: var(--mint);
      }
      input[type="checkbox"] {
        width: 17px;
        height: 17px;
        flex: none;
        margin: 0;
        padding: 0;
        accent-color: var(--accent);
      }
      .days .choice {
        gap: 5px;
        padding: 6px 9px;
      }
      .times {
        align-items: flex-end;
        gap: 16px;
      }
      input[type="time"],
      select {
        display: block;
        width: auto;
        max-width: 100%;
        margin-top: 5px;
        background: var(--bg);
        border-radius: 12px;
        padding: 10px;
      }
      .actions {
        margin-top: 22px;
        border-top: 1px solid var(--line);
        padding-top: 16px;
      }
      [role="status"] {
        overflow-wrap: anywhere;
      }
    `]}};customElements.define("lr-reminders",$t);function I(s){return u`<svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    ${s.map(([a,e])=>{let t=document.createElementNS("http://www.w3.org/2000/svg",a);for(let r in e)t.setAttribute(r,e[r]);return t})}
  </svg>`}var St=class extends z{constructor(){super(...arguments);this.page=new URLSearchParams(location.search).get("view")==="care"?"care":"plants";this.initial="";this.q="";this.filter="";this.edit=null;this.room=null;this.error="";this.busy=!1;this.list=!1;this.ready=!1;this.plants=[];this.rooms=[];this.materials=[];this.soils=[];this.covers=new Map;this.generation=0;this.openReminder=()=>{location.pathname==="/leafroster"&&new URLSearchParams(location.search).get("view")==="care"&&this.navigate("care")};this.selected=new Set;this.batch=null;this.mode="move"}static{this.styles=ee}static{this.properties={hass:{attribute:!1},page:{},q:{},filter:{},edit:{state:!0},room:{state:!0},error:{},busy:{},list:{},ready:{}}}connectedCallback(){super.connectedCallback(),window.addEventListener("location-changed",this.openReminder),window.addEventListener("popstate",this.openReminder)}disconnectedCallback(){window.removeEventListener("location-changed",this.openReminder),window.removeEventListener("popstate",this.openReminder),super.disconnectedCallback()}get ro(){return this.hass?.language?.startsWith("ro")||!1}t(e,t){return this.ro?t:e}updated(e){this.hass&&e.has("hass")&&(!e.get("hass")||e.get("hass").connection!==this.hass.connection)&&this.load()}async load(){let e=++this.generation;this.error="",this.busy=!0;try{let[t,r]=await Promise.all([this.hass.callWS({type:"leafroster/plants/list"}),this.hass.callWS({type:"leafroster/rooms/list",include_settings:!0})]);if(e!==this.generation)return;this.rooms=r.rooms,this.plants=t.plants,this.materials=r.pot_materials,this.soils=r.soil_types,this.ready=!0,this.covers.clear(),this.requestUpdate();let o=[...this.plants],i=async()=>{for(;o.length&&e===this.generation;){let l=o.shift();try{let f=await this.hass.callWS({type:"leafroster/photos/get",plant_id:l.id,thumbnail:!0});f.data&&e===this.generation&&(this.covers.set(l.id,f.data),this.requestUpdate())}catch{}}};Promise.all(Array.from({length:3},i))}catch(t){this.error=t.message||String(t)}finally{e===this.generation&&(this.busy=!1)}}navigate(e){let t=this.renderRoot.querySelector("lr-reminders");if(t?.busy||t?.dirty&&e!=="settings"&&!confirm(this.t("Discard notification edits?","Renun\u021Bi la modific\u0103rile notific\u0103rilor?")))return;let r=this.renderRoot.querySelector("lr-editor");if(!(r&&!r.canLeave())){if(this.room){let o=this.rooms.find(i=>i.area_id===this.room.area_id);if(JSON.stringify(o)!==JSON.stringify(this.room)&&!confirm(this.t("Discard room edits?","Renun\u021Bi la modific\u0103rile camerei?")))return}this.go(e)}}go(e){if(this.busy||this.renderRoot.querySelector("lr-transfer")?.busy)return;let t=this.renderRoot.querySelector("lr-care");t?.busy||t?.draft&&!confirm(this.t("Discard schedule edits?","Renun\u021Bi la modific\u0103rile programului?"))||(t&&e==="care"&&(t.tab="today",t.filters={},t.day="",t.open(),t.load()),this.clearBatch(),this.initial="",this.page=e,this.room=this.edit=null,this.filter=this.q=this.error="",this.renderRoot.querySelector(".scroll")?.scrollTo(0,0))}reading(e){let t=this.hass.states?.[e];return!t||["unknown","unavailable"].includes(t.state)?"\u2014":t.state+" "+(t.attributes.unit_of_measurement||"")}roomForm(){let e=this.room,t=this.t.bind(this),r=(i,l,f)=>u`<label
        >${l}<select
          @change=${n=>e[i]=n.target.value||null}
        >
          ${f.map(([n,d])=>u`<option value=${n} ?selected=${n===(e[i]||"")}>
                ${d}
              </option>`)}
        </select></label
      >`,o=(i,l)=>{let f=i+"_entity_id",n=Object.entries(this.hass.states).filter(([d,p])=>d.startsWith("sensor.")&&p.attributes.device_class===i).map(([d,p])=>[d,(p.attributes.friendly_name||d)+" \xB7 "+d]);return e[f]&&!n.some(([d])=>d===e[f])&&n.push([e[f],e[f]+" \u2014"]),r(f,l,[["","\u2014"],...n])};return u`<section class="form">
      <button @click=${()=>this.go("rooms")}>
        ${I(Je)}${t("Rooms","Camere")}
      </button>
      <h1>${e.name}</h1>
      ${r("room_type",t("Location","Amplasare"),[["indoor",t("Indoor","Interior")],["outdoor",t("Outdoor","Exterior")]])}
      ${r("default_light",t("Default light","Lumin\u0103 implicit\u0103"),[["sunny",t("Sunny","Soare")],["partly_sunny",t("Partly sunny","Par\u021Bial \xEEnsorit")],["partly_shaded",t("Partly shaded","Semiumbr\u0103")],["shaded",t("Shaded","Umbr\u0103")]])}
      ${o("temperature",t("Temperature","Temperatur\u0103"))}${o("humidity",t("Humidity","Umiditate"))}
      <label
        ><input
          type="checkbox"
          .checked=${e.misting_enabled}
          @change=${i=>e.misting_enabled=i.target.checked}
        />
        ${t("Allow misting","Permite pulverizarea")}</label
      >
      <label
        >${t("Notes","Noti\u021Be")}<textarea
          .value=${e.notes||""}
          @input=${i=>e.notes=i.target.value}
        ></textarea>
      </label>
      <button class="primary" ?disabled=${this.busy} @click=${this.saveRoom}>
        ${t("Save","Salveaz\u0103")}
      </button>
    </section>`}async saveRoom(){let{area_id:e,revision:t,room_type:r,default_light:o,temperature_entity_id:i,humidity_entity_id:l,misting_enabled:f,notes:n}=this.room;this.busy=!0;let d=this.rooms.find(h=>h.area_id===e),p=Object.fromEntries(Object.entries({room_type:r,default_light:o,temperature_entity_id:i,humidity_entity_id:l,misting_enabled:f,notes:n||null}).filter(([h,m])=>d[h]!==m));if(!Object.keys(p).length){this.busy=!1,this.go("rooms");return}try{await this.hass.callWS({type:"leafroster/rooms/update",area_id:e,expected_revision:t,...p}),this.busy=!1,this.go("rooms"),await this.load()}catch(h){this.error=h.message||String(h)}finally{this.busy=!1}}clearBatch(){this.selected.clear(),this.batch=null,this.mode="move",this.requestUpdate()}async startBatch(){this.busy=!0;try{this.batch=await this.hass.callWS({type:"leafroster/care/list"}),this.requestUpdate()}catch(e){this.error=e.message}finally{this.busy=!1}}async applyBatch(e){if(e.preventDefault(),!this.selected.size||this.busy)return;let t=e.target,r=new FormData(t),o=this.t.bind(this),i={type:"leafroster/care/apply",action:this.mode,plant_ids:[...this.selected],expected_revision:this.batch.revision},l=()=>crypto.randomUUID?.()??"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,f=>{let n=crypto.getRandomValues(new Uint8Array(1))[0]&15;return(f==="x"?n:n&3|8).toString(16)});this.mode==="move"&&(i.area_id=r.get("area")),this.mode==="profile"&&(i.action="configure",i.profile_id=r.get("profile")||null),this.mode==="schedule"&&(i.action="configure",i.activity=r.get("activity"),i.rule={enabled:!0,intervals:Array.from({length:12},(f,n)=>r.has("m"+n)?Number(r.get("days")):0)},r.get("first")&&(i.first_due_date=r.get("first"))),this.busy=!0,this.error="";try{let f=await this.hass.callWS({...i,preview:!0,request_id:l()}),n=f.tasks.filter((m,x)=>this.selected.has(m.plant_id)&&(m.due_date!==this.batch.tasks[x]?.due_date||m.status!==this.batch.tasks[x]?.status)),d=f.plants.filter(m=>this.selected.has(m.id)).map(m=>m.name).join(", "),p=t.elements.operation.selectedOptions[0].text,h=t.elements.area?.selectedOptions[0]?.text||t.elements.profile?.selectedOptions[0]?.text||"";if(!confirm(p+" "+h+" ("+this.selected.size+`)
`+d+`
`+o("Changed tasks","Activit\u0103\u021Bi modificate")+": "+n.length))return;await this.hass.callWS({...i,request_id:l()}),this.clearBatch(),this.filter=this.q="",await this.load()}catch(f){this.error=f.message,this.renderRoot.querySelector(".scroll")?.scrollTo(0,0)}finally{this.busy=!1}}bulk(e){let t=this.t.bind(this);return this.batch?u`<form class="batch" @submit=${this.applyBatch}>
      <fieldset ?disabled=${this.busy}>
        <button
          type="button"
          @click=${()=>{this.selected=new Set(e.map(r=>r.id)),this.requestUpdate()}}
        >
          ${t("Select all","Selecteaz\u0103 tot")} (${e.length})
        </button>
        <select
          name="operation"
          aria-label=${t("Action","Ac\u021Biune")}
          @change=${r=>{this.mode=r.target.value,this.requestUpdate()}}
        >
          <option value="move">${t("Move to room","Mut\u0103 \xEEn camera")}</option>
          <option value="profile">
            ${t("Assign profile","Atribuie profil")}
          </option>
          <option value="schedule">
            ${t("Replace schedule","\xCEnlocuie\u0219te programul")}
          </option>
          <option value="archive">${t("Archive","Arhiveaz\u0103")}</option>
        </select>
        ${this.mode==="move"?u`<select name="area" required aria-label=${t("Room","Camer\u0103")}>
              <option value="">—</option>
              ${this.rooms.map(r=>u`<option value=${r.area_id}>${r.name}</option>`)}
            </select>`:this.mode==="profile"?u`<select name="profile" aria-label=${t("Profile","Profil")}>
                  <option value="">
                    ${t("Detach profile","Elimin\u0103 profilul")}
                  </option>
                  ${this.batch.profiles.map(r=>u`<option value=${r.id}>${r.name}</option>`)}</select
                ><small
                  >${t("Individual rules are kept","Regulile individuale se p\u0103streaz\u0103")}</small
                >`:this.mode==="schedule"?u` <select
                    name="activity"
                    aria-label=${t("Activity","Activitate")}
                  >
                    ${["watering","fertilizing","misting","cleaning"].map((r,o)=>u`<option value=${r}>
                          ${this.ro?["Udare","Fertilizare","Pulverizare","Cur\u0103\u021Bare"][o]:r}
                        </option>`)}
                  </select>
                  <label
                    >${t("Days","Zile")}
                    <input type="number" min="1" max="730" required name="days"
                  /></label>
                  <label
                    >${t("First date if unknown","Prima dat\u0103 dac\u0103 lipse\u0219te")}
                    <input type="date" name="first"
                  /></label>
                  ${Array.from({length:12},(r,o)=>u`<label
                        ><input
                          type="checkbox"
                          checked
                          name=${"m"+o}
                        />${new Date(2026,o,1).toLocaleString(this.ro?"ro":"en",{month:"short"})}</label
                      >`)}`:c}
        <button
          class="primary"
          ?disabled=${!this.selected.size||this.selected.size>250}
        >
          ${t("Preview","Previzualizare")} (${this.selected.size})
        </button>
        <button type="button" @click=${this.clearBatch}>
          ${t("Cancel","Anuleaz\u0103")}
        </button>
      </fieldset>
    </form>`:u`<button ?disabled=${this.busy} @click=${this.startBatch}>
        ${t("Select","Selecteaz\u0103")}
      </button>`}collection(){let e=this.t.bind(this),t=this.page==="archive",r=this.page==="rooms",o=this.plants.filter(m=>!!m.archived_at===t),i=new Map;for(let m of o)i.set(m.area_id,(i.get(m.area_id)??0)+1);let l=this.rooms.filter(m=>i.has(m.area_id)),f=l.some(m=>m.area_id===this.filter)?this.filter:"",n=o.filter(m=>(!f||m.area_id===f)&&[m.name,m.common_name,m.scientific_name,m.cultivar].join(" ").toLowerCase().includes(this.q.trim().toLowerCase())),d=r?e("Rooms","Camere"):t?e("Archive","Arhiv\u0103"):e("Plants","Plante"),p=e("Add plant","Adaug\u0103 plant\u0103"),h=r?e("Create an Area in Home Assistant to get started.","Creeaz\u0103 o zon\u0103 \xEEn Home Assistant pentru a \xEEncepe."):t?e("No archived plants","Arhiva este goal\u0103"):o.length?e("No matching plants","Niciun rezultat"):e("Meet Leafy! Add your first plant.","Leafy te salut\u0103! Adaug\u0103 prima plant\u0103.");return u`<div class="row">
        <h1>
          ${d} <small>(${r?this.rooms.length:o.length})</small>
        </h1>
        ${!r&&!t&&o.length&&!this.batch?this.bulk(n):c}
        ${!r&&!t&&!this.batch?u`<button
              class="primary"
              aria-label=${p}
              @click=${()=>this.edit={area_id:f||null}}
            >
              ${I(rt)}<span>${p}</span>
            </button>`:c}
      </div>
      ${!r&&o.length?u`<div class="row">
              <label class="search"
                >${I(st)}<input
                  type="search"
                  .value=${this.q}
                  @input=${m=>{this.selected.clear(),this.q=m.target.value}}
                  placeholder=${e("Search plants","Caut\u0103 o plant\u0103")} /></label
              ><button
                aria-label=${this.list?e("Grid","Gril\u0103"):e("List","List\u0103")}
                @click=${()=>this.list=!this.list}
              >
                ${I(this.list?et:tt)}
              </button>
            </div>
            <div
              class="chips"
              role="group"
              aria-label=${e("Filter by room","Filtreaz\u0103 dup\u0103 camer\u0103")}
            >
              ${[{area_id:"",name:e("All","Toate")},...l].map(m=>u`<button
                    aria-pressed=${f===m.area_id}
                    @click=${()=>{this.selected.clear(),this.filter=m.area_id}}
                  >
                    <span>${m.name}</span
                    ><span class="count"
                      >${m.area_id?i.get(m.area_id):o.length}</span
                    >
                  </button>`)}
            </div>`:c}
      ${this.batch?this.bulk(n):c}
      ${(r?this.rooms:n).length?r?u`<div class="rooms">
              ${this.rooms.map(m=>u`<button
                    class="room"
                    @click=${()=>this.room={...m}}
                  >
                    ${I(de)}
                    <div>
                      <strong>${m.name}</strong>
                      <p>
                        ${e("Plants","Plante")}: ${i.get(m.area_id)??0}
                        ·
                        ${[this.reading(m.temperature_entity_id),this.reading(m.humidity_entity_id)].join(" / ")}
                      </p>
                      ${e("Misting","Pulverizare")}:
                      ${m.misting_enabled?e("On","Da"):e("Off","Nu")}
                    </div>
                    ${I(Ye)}
                  </button>`)}
            </div>`:u` <div class=${this.list?"grid compact":"grid"}>
              ${n.map(m=>u`<button
                    class="card"
                    aria-pressed=${this.batch?this.selected.has(m.id):c}
                    @click=${()=>{if(this.batch){this.selected.has(m.id)?this.selected.delete(m.id):this.selected.add(m.id),this.requestUpdate();return}this.edit=m,this.renderRoot.querySelector(".scroll")?.scrollTo(0,0)}}
                  >
                    <div class="photo">
                      ${this.covers.has(m.id)?u`<img alt="" src=${this.covers.get(m.id)} />`:I(De)}
                    </div>
                    <div class="info">
                      <strong
                        >${[m.name,m.common_name].filter(Boolean).join(" \xB7 ")}</strong
                      >
                      <p>
                        ${I(de)}${this.rooms.find(x=>x.area_id===m.area_id)?.name||(m.area_id?e("Missing area","Zon\u0103 lips\u0103"):e("Unassigned","F\u0103r\u0103 zon\u0103"))}
                      </p>
                    </div>
                  </button>`)}
            </div>`:u`<div class="empty">
            <img src=${Y} alt="Leafy" />
            <h2>${h}</h2>
          </div>`}`}render(){if(!this.hass)return c;let e=this.t.bind(this),t=this.hass.themes?.darkMode??matchMedia("(prefers-color-scheme: dark)").matches;this.toggleAttribute("dark",t);let r=[["care",Be,e("Care","\xCEngrijire")],["plants",De,e("Plants","Plante")],["rooms",de,e("Rooms","Camere")],["archive",Ke,e("Archive","Arhiv\u0103")],["settings",it,e("Settings","Set\u0103ri")]];return u`<div class="viewport">
      <div class="scroll">
        <header>
          <div class="row">
            <button
              aria-label=${e("Menu","Meniu")}
              @click=${()=>this.dispatchEvent(new CustomEvent("hass-toggle-menu",{bubbles:!0,composed:!0}))}
            >
              ${I(at)}</button
            ><b><img alt="" src=${t?Vt:jt} />LeafRoster</b>
            <nav>
              ${r.map(([o,i,l])=>u`<button
                    aria-pressed=${this.page===o}
                    @click=${()=>this.navigate(o)}
                  >
                    ${I(i)}${l}
                  </button>`)}
            </nav>
            ${!this.edit&&!this.room?u`<button
                  aria-label=${e("Reload","Re\xEEncarc\u0103")}
                  ?disabled=${this.busy}
                  @click=${()=>{this.page==="care"&&this.renderRoot.querySelector("lr-care")?.load(),this.load()}}
                >
                  ${I(ot)}
                </button>`:c}
          </div>
        </header>
        <main>
          ${this.error?u`<p role="alert">${this.error}</p>`:c}
          ${this.ready?this.edit?u`${this.edit.id&&!this.edit.archived_at?u`<button
                        class="primary"
                        @click=${()=>{if(!this.renderRoot.querySelector("lr-editor")?.canLeave())return;let i=this.edit.id;this.go("care"),this.initial=i}}
                      >
                        ${I(Be)}${e("Care schedule","Program de \xEEngrijire")}
                      </button>`:c}<lr-editor
                    .plant=${this.edit}
                    .hass=${this.hass}
                    .rooms=${this.rooms}
                    .potMaterials=${this.materials}
                    .soilTypes=${this.soils}
                    .ro=${this.ro}
                    @close=${()=>this.edit=null}
                    @saved=${()=>{this.edit=null,this.q=this.filter="",this.load()}}
                  ></lr-editor>`:this.room?this.roomForm():this.page==="care"?u`<lr-care
                      .hass=${this.hass}
                      .ro=${this.ro}
                      .rooms=${this.rooms}
                      .initial=${this.initial}
                      .covers=${this.covers}
                      @top=${()=>this.renderRoot.querySelector(".scroll")?.scrollTo(0,0)}
                    ></lr-care>`:this.page==="settings"?u`<lr-reminders
                          .hass=${this.hass}
                          .ro=${this.ro}
                        ></lr-reminders
                        ><lr-transfer
                          .hass=${this.hass}
                          .ro=${this.ro}
                          @changed=${()=>this.load()}
                        ></lr-transfer>`:this.collection():this.busy?"\u2026":c}
        </main>
      </div>
    </div>`}};customElements.define("leafroster-panel",St);
/*! Bundled license information:

@lit/reactive-element/css-tag.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

@lit/reactive-element/reactive-element.js:
lit-html/lit-html.js:
lit-element/lit-element.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/is-server.js:
  (**
   * @license
   * Copyright 2022 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lucide/dist/esm/icons/archive.js:
lucide/dist/esm/icons/arrow-left.js:
lucide/dist/esm/icons/chevron-right.js:
lucide/dist/esm/icons/house.js:
lucide/dist/esm/icons/layout-grid.js:
lucide/dist/esm/icons/leaf.js:
lucide/dist/esm/icons/list.js:
lucide/dist/esm/icons/menu.js:
lucide/dist/esm/icons/plus.js:
lucide/dist/esm/icons/refresh-cw.js:
lucide/dist/esm/icons/search.js:
lucide/dist/esm/icons/settings.js:
lucide/dist/esm/icons/sprout.js:
lucide/dist/esm/lucide.js:
  (**
   * @license lucide v0.562.0 - ISC
   *
   * This source code is licensed under the ISC license.
   * See the LICENSE file in the root directory of this source tree.
   *)
*/
