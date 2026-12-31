(()=>{var ho=document.createElement("style");ho.textContent=`.fbo-form-preview {
  display: flex;
  flex-direction: column;
  font-family: var(--vscode-font-family);
  font-size: var(--vscode-font-size);
  color: var(--vscode-editor-foreground);
}

.general-section {
  padding-bottom: 10px;
  margin-bottom: 10px;
  border-bottom: 1px solid var(--vscode-panel-border);
}

/* FIX-09a: Custom tab list for wrapping */
.fbo-tab-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0;
  align-items: flex-end;
  border-bottom: 1px solid var(--vscode-panel-border);
  margin-bottom: 10px;
}
.fbo-tab-item {
  flex: 0 0 auto;
  white-space: nowrap;
  padding: 8px 12px;
  cursor: pointer;
  border-bottom: 1px solid transparent;
  color: var(--vscode-panelTitle-inactiveForeground);
}
.fbo-tab-item.active {
  color: var(--vscode-panelTitle-activeForeground);
  border-bottom: 1px solid var(--vscode-panelTitle-activeBorder);
}
.fbo-tab-item:hover {
  color: var(--vscode-panelTitle-activeForeground);
}

.tabs-section {
  flex: 1;
}

/* Footer sticky d\u01B0\u1EDBi c\xF9ng */
.footer-section {
  border-top: 1px solid var(--vscode-panel-border);
  padding-top: 6px;
  margin-top: 6px;
  position: sticky;
  bottom: 0;
  background: var(--vscode-editor-background);
  z-index: 10;
  /* FIX-14: \u0111\u1EC3 nguy\xEAn block \u0111\u1EC3 grid t\u1EF1 chi\u1EBFm chi\u1EC1u ngang v\xE0 gi\xE3n anchor 1fr */
  display: block; 
}

.category-panel {
  display: flex;
  flex-direction: column;
  padding: 6px 0;
}

/* FIX-02/03: row l\xE0 CSS grid; overflow hidden \u0111\u1EC3 c\u1ED9t 0px th\u1EADt s\u1EF1 \u1EA9n */
.form-row {
  overflow: hidden;
}

.form-cell {
  display: flex;
  flex-direction: column;
  justify-content: center;
  overflow: hidden;
  box-sizing: border-box;
  padding: 0;
  margin: 0;
  justify-self: stretch;
  width: 100%;
}

.form-cell:not(.form-cell--label) {
  padding-right: 4px;
}

/* FIX-15: label kh\xF4ng min-width:0 \u2014 tr\xE1nh grid co h\u1EB9p h\u01A1n columns XML */
.form-cell--label {
  overflow: hidden;
  min-width: unset;
  z-index: 1;
}

.form-cell:not(.form-cell--label) {
  min-width: 0;
}

/* FIX-03: empty cell gi\u1EEF ch\u1ED7 gap '-' */
.form-cell-empty {
  box-sizing: border-box;
  flex-shrink: 0;
  padding: 0;
}

.field-label {
  font-weight: 500;
  /* Gi\u1ED1ng FBO web: 1 d\xF2ng; clip \u0111\xFAng theo b\u1EC1 ngang c\u1ED9t (kh\xF4ng wrap, kh\xF4ng ellipsis) */
  white-space: nowrap;
  overflow: hidden;
  text-overflow: clip;
  box-sizing: border-box;
  /* Font g\u1EA7n FBO; c\u1ED9t label c\xF2n \u0111\u01B0\u1EE3c +LABEL_COL_PAD_PX trong JS */
  font-size: 11px;
  line-height: 1.2;
  width: 100%;
  padding: 0;
  margin: 0;
}

.description-html {
  font-size: 0.9em;
}

/* readOnly / %l: ch\u1EEF + g\u1EA1ch d\u01B0\u1EDBi m\u1ECFng (ki\u1EC3u FBO display), kh\xF4ng \xF4 input toolkit */
.readonly-value {
  display: block;
  width: 100%;
  max-width: 100%;
  align-self: stretch;
  box-sizing: border-box;
  padding: 2px 0 3px;
  margin: 0;
  border: none;
  border-bottom: 1px solid var(--vscode-panel-border);
  background: transparent;
  color: var(--vscode-foreground);
  font-size: 11px;
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: clip;
  opacity: 0.92;
  min-height: 18px;
}

.grid-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px;
  border: 1px dashed var(--vscode-panel-border);
  background: var(--vscode-editor-inactiveSelectionBackground);
  min-height: 60px;
}

.error-banner {
  color: var(--vscode-errorForeground, #f48771);
  background: rgba(244, 135, 113, 0.1);
  padding: 10px;
  border-radius: 4px;
}

.loading {
  opacity: 0.6;
  padding: 10px;
}

/* vscode toolkit components: fill width */
vscode-text-field,
vscode-dropdown,
vscode-checkbox {
  width: 100%;
  box-sizing: border-box;
  overflow: hidden;
  min-width: 0;
}

/* FEAT-01: Toolbar & Guide Lines */
.fbo-toolbar {
  position: sticky;
  top: 0;
  display: flex;
  gap: 8px;
  padding: 8px 0;
  margin-bottom: 12px;
  border-bottom: 1px solid var(--vscode-panel-border);
  background: var(--vscode-editor-background);
  z-index: 50;
}

.fbo-toolbar-btn {
  background: var(--vscode-button-secondaryBackground);
  color: var(--vscode-button-secondaryForeground);
  border: 1px solid var(--vscode-button-border, transparent);
  padding: 4px 8px;
  border-radius: 2px;
  cursor: pointer;
  font-size: 11px;
}
.fbo-toolbar-btn:hover {
  background: var(--vscode-button-secondaryHoverBackground);
}
.fbo-toolbar-btn.active {
  background: var(--vscode-button-background);
  color: var(--vscode-button-foreground);
}

.layout-guide-layer {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  right: 0;
  pointer-events: none;
  z-index: 100;
  overflow: hidden;
}

.guide-line {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
}
.guide-line span {
  font-size: 10px;
  font-weight: bold;
  padding: 2px 4px;
  border-radius: 2px;
  white-space: nowrap;
  margin-left: 2px;
  margin-top: 4px;
}

.guide-anchor {
  background-color: rgba(255, 165, 0, 0.85); /* Cam */
}
.guide-anchor span {
  background-color: rgba(255, 165, 0, 0.95);
  color: #000;
}

.guide-split {
  background-color: rgba(0, 200, 200, 0.9); /* Cyan */
}
.guide-split span {
  background-color: rgba(0, 200, 200, 0.95);
  color: #000;
}

/* FEAT-02: Guide Hover Tooltip */
.guide-line {
  pointer-events: auto; /* enable hover */
  padding-right: 6px; /* expand hit area */
  padding-left: 6px;
  margin-left: -6px; /* visually center the 2px line in the hit area */
  background-clip: content-box; /* ensure background only affects the 2px width */
  z-index: 101; /* above normal content */
}

.guide-tooltip {
  position: absolute;
  top: 0;
  left: 100%;
  margin-left: 8px;
  width: max-content;
  max-width: 250px;
  background: var(--vscode-editorWidget-background);
  color: var(--vscode-editorWidget-foreground);
  border: 1px solid var(--vscode-editorWidget-border);
  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
  padding: 8px 10px;
  font-size: 12px;
  border-radius: 4px;
  z-index: 200;
  pointer-events: none;
  white-space: normal;
}

.guide-tooltip.tooltip-flip {
  left: auto;
  right: 100%;
  margin-left: 0;
  margin-right: 8px;
}

.form-cell:hover, .form-cell-empty:hover {
  cursor: pointer;
  background-color: var(--vscode-editor-inactiveSelectionBackground, rgba(128, 128, 128, 0.1));
}

/* Fix for disabled fields swallowing click events */
.form-cell [disabled] {
  pointer-events: none;
}

`;document.head.appendChild(ho);var Ct,A,go,zi,de,uo,bo,vo,nn,xt,tt,yo,sn,on,rn,ji,wt={},kt=[],Ui=/acit|ex(?:s|g|n|p|$)|rph|grid|ows|mnc|ntw|ine[ch]|zoo|^ord|itera/i,St=Array.isArray;function oe(n,e){for(var t in e)n[t]=e[t];return n}function an(n){n&&n.parentNode&&n.parentNode.removeChild(n)}function Ot(n,e,t){var o,i,r,s={};for(r in e)r=="key"?o=e[r]:r=="ref"?i=e[r]:s[r]=e[r];if(arguments.length>2&&(s.children=arguments.length>3?Ct.call(arguments,2):t),typeof n=="function"&&n.defaultProps!=null)for(r in n.defaultProps)s[r]===void 0&&(s[r]=n.defaultProps[r]);return _t(n,s,o,i,null)}function _t(n,e,t,o,i){var r={type:n,props:e,key:t,ref:o,__k:null,__:null,__b:0,__e:null,__c:null,constructor:void 0,__v:i??++go,__i:-1,__u:0};return i==null&&A.vnode!=null&&A.vnode(r),r}function Tt(n){return n.children}function he(n,e){this.props=n,this.context=e}function Ce(n,e){if(e==null)return n.__?Ce(n.__,n.__i+1):null;for(var t;e<n.__k.length;e++)if((t=n.__k[e])!=null&&t.__e!=null)return t.__e;return typeof n.type=="function"?Ce(n):null}function qi(n){if(n.__P&&n.__d){var e=n.__v,t=e.__e,o=[],i=[],r=oe({},e);r.__v=e.__v+1,A.vnode&&A.vnode(r),ln(n.__P,r,e,n.__n,n.__P.namespaceURI,32&e.__u?[t]:null,o,t??Ce(e),!!(32&e.__u),i),r.__v=e.__v,r.__.__k[r.__i]=r,$o(o,r,i),e.__e=e.__=null,r.__e!=t&&xo(r)}}function xo(n){if((n=n.__)!=null&&n.__c!=null)return n.__e=n.__c.base=null,n.__k.some(function(e){if(e!=null&&e.__e!=null)return n.__e=n.__c.base=e.__e}),xo(n)}function po(n){(!n.__d&&(n.__d=!0)&&de.push(n)&&!$t.__r++||uo!=A.debounceRendering)&&((uo=A.debounceRendering)||bo)($t)}function $t(){try{for(var n,e=1;de.length;)de.length>e&&de.sort(vo),n=de.shift(),e=de.length,qi(n)}finally{de.length=$t.__r=0}}function _o(n,e,t,o,i,r,s,a,d,l,h){var p,c,u,g,y,C,x=o&&o.__k||kt,v=e.length;for(d=Wi(t,e,x,d,v),p=0;p<v;p++)(u=t.__k[p])!=null&&(c=u.__i!=-1&&x[u.__i]||wt,u.__i=p,C=ln(n,u,c,i,r,s,a,d,l,h),g=u.__e,u.ref&&c.ref!=u.ref&&(c.ref&&cn(c.ref,null,u),h.push(u.ref,u.__c||g,u)),y==null&&g!=null&&(y=g),4&u.__u?(d=wo(u,d,n),c.__e&&(c.__e=null)):typeof u.type=="function"&&C!==void 0?d=C:g&&(d=g.nextSibling),u.__u&=-7);return t.__e=y,d}function Wi(n,e,t,o,i){var r,s,a,d,l,h=t.length,p=h,c=0;for(n.__k=new Array(i),r=0;r<i;r++)(s=e[r])!=null&&typeof s!="boolean"&&typeof s!="function"?(typeof s=="string"||typeof s=="number"||typeof s=="bigint"||s.constructor==String?s=n.__k[r]=_t(null,s,null,null,null):St(s)?s=n.__k[r]=_t(Tt,{children:s},null,null,null):s.constructor===void 0&&s.__b>0?s=n.__k[r]=_t(s.type,s.props,s.key,s.ref?s.ref:null,s.__v):n.__k[r]=s,d=r+c,s.__=n,s.__b=n.__b+1,a=null,(l=s.__i=Gi(s,t,d,p))!=-1&&(p--,(a=t[l])&&(a.__u|=2)),a==null||a.__v==null?(l==-1&&(i>h?c--:i<h&&c++),typeof s.type!="function"&&(s.__u|=4)):l!=d&&(l==d-1?c--:l==d+1?c++:(l>d?c--:c++,s.__u|=4))):n.__k[r]=null;if(p)for(r=0;r<h;r++)(a=t[r])!=null&&(2&a.__u)==0&&(a.__e==o&&(o=Ce(a)),So(a,a));return o}function wo(n,e,t){var o,i;if(typeof n.type=="function"){for(o=n.__k,i=0;o&&i<o.length;i++)o[i]&&(o[i].__=n,e=wo(o[i],e,t));return e}n.__e!=e&&(e&&n.type&&!e.parentNode&&(e=Ce(n)),e=t.insertBefore(n.__e,e||null));do e=e&&e.nextSibling;while(e!=null&&e.nodeType==8);return e}function Gi(n,e,t,o){var i,r,s,a=n.key,d=n.type,l=e[t],h=l!=null&&(2&l.__u)==0;if(l===null&&a==null||h&&a==l.key&&d==l.type)return t;if(o>(h?1:0)){for(i=t-1,r=t+1;i>=0||r<e.length;)if((l=e[s=i>=0?i--:r++])!=null&&(2&l.__u)==0&&a==l.key&&d==l.type)return s}return-1}function fo(n,e,t){e[0]=="-"?n.setProperty(e,t??""):n[e]=t==null?"":typeof t!="number"||Ui.test(e)?t:t+"px"}function yt(n,e,t,o,i){var r,s;e:if(e=="style")if(typeof t=="string")n.style.cssText=t;else{if(typeof o=="string"&&(n.style.cssText=o=""),o)for(e in o)t&&e in t||fo(n.style,e,"");if(t)for(e in t)o&&t[e]==o[e]||fo(n.style,e,t[e])}else if(e[0]=="o"&&e[1]=="n")r=e!=(e=e.replace(yo,"$1")),s=e.toLowerCase(),e=s in n||e=="onFocusOut"||e=="onFocusIn"?s.slice(2):e.slice(2),n.l||(n.l={}),n.l[e+r]=t,t?o?t[tt]=o[tt]:(t[tt]=sn,n.addEventListener(e,r?rn:on,r)):n.removeEventListener(e,r?rn:on,r);else{if(i=="http://www.w3.org/2000/svg")e=e.replace(/xlink(H|:h)/,"h").replace(/sName$/,"s");else if(e!="width"&&e!="height"&&e!="href"&&e!="list"&&e!="form"&&e!="tabIndex"&&e!="download"&&e!="rowSpan"&&e!="colSpan"&&e!="role"&&e!="popover"&&e in n)try{n[e]=t??"";break e}catch{}typeof t=="function"||(t==null||t===!1&&e[4]!="-"?n.removeAttribute(e):n.setAttribute(e,e=="popover"&&t==1?"":t))}}function mo(n){return function(e){if(this.l){var t=this.l[e.type+n];if(e[xt]==null)e[xt]=sn++;else if(e[xt]<t[tt])return;return t(A.event?A.event(e):e)}}}function ln(n,e,t,o,i,r,s,a,d,l){var h,p,c,u,g,y,C,x,v,T,P,X,$e,j,M,Z,H=e.type;if(e.constructor!==void 0)return null;128&t.__u&&(d=!!(32&t.__u),r=[a=e.__e=t.__e]),(h=A.__b)&&h(e);e:if(typeof H=="function"){p=s.length;try{if(v=e.props,T=H.prototype&&H.prototype.render,P=(h=H.contextType)&&o[h.__c],X=h?P?P.props.value:h.__:o,t.__c?x=(c=e.__c=t.__c).__=c.__E:(T?e.__c=c=new H(v,X):(e.__c=c=new he(v,X),c.constructor=H,c.render=Qi),P&&P.sub(c),c.state||(c.state={}),c.__n=o,u=c.__d=!0,c.__h=[],c._sb=[]),T&&c.__s==null&&(c.__s=c.state),T&&H.getDerivedStateFromProps!=null&&(c.__s==c.state&&(c.__s=oe({},c.__s)),oe(c.__s,H.getDerivedStateFromProps(v,c.__s))),g=c.props,y=c.state,c.__v=e,u)T&&H.getDerivedStateFromProps==null&&c.componentWillMount!=null&&c.componentWillMount(),T&&c.componentDidMount!=null&&c.__h.push(c.componentDidMount);else{if(T&&H.getDerivedStateFromProps==null&&v!==g&&c.componentWillReceiveProps!=null&&c.componentWillReceiveProps(v,X),e.__v==t.__v||!c.__e&&c.shouldComponentUpdate!=null&&c.shouldComponentUpdate(v,c.__s,X)===!1){e.__v!=t.__v&&(c.props=v,c.state=c.__s,c.__d=!1),e.__e=t.__e,e.__k=t.__k,e.__k.some(function(ce){ce&&(ce.__=e)}),kt.push.apply(c.__h,c._sb),c._sb=[],c.__h.length&&s.push(c),a=Ce(t);break e}c.componentWillUpdate!=null&&c.componentWillUpdate(v,c.__s,X),T&&c.componentDidUpdate!=null&&c.__h.push(function(){c.componentDidUpdate(g,y,C)})}if(c.context=X,c.props=v,c.__P=n,c.__e=!1,$e=A.__r,j=0,T)c.state=c.__s,c.__d=!1,$e&&$e(e),h=c.render(c.props,c.state,c.context),kt.push.apply(c.__h,c._sb),c._sb=[];else do c.__d=!1,$e&&$e(e),h=c.render(c.props,c.state,c.context),c.state=c.__s;while(c.__d&&++j<25);c.state=c.__s,c.getChildContext!=null&&(o=oe(oe({},o),c.getChildContext())),T&&!u&&c.getSnapshotBeforeUpdate!=null&&(C=c.getSnapshotBeforeUpdate(g,y)),M=h!=null&&h.type===Tt&&h.key==null?Co(h.props.children):h,a=_o(n,St(M)?M:[M],e,t,o,i,r,s,a,d,l),c.base=e.__e,e.__u&=-161,c.__h.length&&s.push(c),x&&(c.__E=c.__=null)}catch(ce){if(s.length=p,e.__v=null,d||r!=null){if(ce.then){for(e.__u|=d?160:128;a&&a.nodeType==8&&a.nextSibling;)a=a.nextSibling;r!=null&&(r[r.indexOf(a)]=null),e.__e=a}else if(r!=null)for(Z=r.length;Z--;)an(r[Z])}else e.__e=t.__e;e.__k==null&&(e.__k=t.__k||[]),ce.then||ko(e),A.__e(ce,e,t)}}else r==null&&e.__v==t.__v?(e.__k=t.__k,e.__e=t.__e):a=e.__e=Xi(t.__e,e,t,o,i,r,s,d,l);return(h=A.diffed)&&h(e),128&e.__u?void 0:a}function ko(n){n&&(n.__c&&(n.__c.__e=!0),n.__k&&n.__k.some(ko))}function $o(n,e,t){for(var o=0;o<t.length;o++)cn(t[o],t[++o],t[++o]);A.__c&&A.__c(e,n),n.some(function(i){try{n=i.__h,i.__h=[],n.some(function(r){r.call(i)})}catch(r){A.__e(r,i.__v)}})}function Co(n){return typeof n!="object"||n==null||n.__b>0?n:St(n)?n.map(Co):n.constructor!==void 0?null:oe({},n)}function Xi(n,e,t,o,i,r,s,a,d){var l,h,p,c,u,g,y,C=t.props||wt,x=e.props,v=e.type;if(v=="svg"?i="http://www.w3.org/2000/svg":v=="math"?i="http://www.w3.org/1998/Math/MathML":i||(i="http://www.w3.org/1999/xhtml"),r!=null){for(l=0;l<r.length;l++)if((u=r[l])&&"setAttribute"in u==!!v&&(v?u.localName==v:u.nodeType==3)){n=u,r[l]=null;break}}if(n==null){if(v==null)return document.createTextNode(x);n=document.createElementNS(i,v,x.is&&x),a&&(A.__m&&A.__m(e,r),a=!1),r=null}if(v==null)C===x||a&&n.data==x||(n.data=x);else{if(r=v=="textarea"&&x.defaultValue!=null?null:r&&Ct.call(n.childNodes),!a&&r!=null)for(C={},l=0;l<n.attributes.length;l++)C[(u=n.attributes[l]).name]=u.value;for(l in C)u=C[l],l=="dangerouslySetInnerHTML"?p=u:l=="children"||l in x||l=="value"&&"defaultValue"in x||l=="checked"&&"defaultChecked"in x||yt(n,l,null,u,i);for(l in x)u=x[l],l=="children"?c=u:l=="dangerouslySetInnerHTML"?h=u:l=="value"?g=u:l=="checked"?y=u:a&&typeof u!="function"||C[l]===u||yt(n,l,u,C[l],i);if(h)a||p&&(h.__html==p.__html||h.__html==n.innerHTML)||(n.innerHTML=h.__html),e.__k=[];else if(p&&(n.innerHTML=""),_o(e.type=="template"?n.content:n,St(c)?c:[c],e,t,o,v=="foreignObject"?"http://www.w3.org/1999/xhtml":i,r,s,r?r[0]:t.__k&&Ce(t,0),a,d),r!=null)for(l=r.length;l--;)an(r[l]);a&&v!="textarea"||(l="value",v=="progress"&&g==null?n.removeAttribute("value"):g!=null&&(g!==n[l]||v=="progress"&&!g||v=="option"&&g!=C[l])&&yt(n,l,g,C[l],i),l="checked",y!=null&&y!=n[l]&&yt(n,l,y,C[l],i))}return n}function cn(n,e,t){try{if(typeof n=="function"){var o=typeof n.__u=="function";o&&n.__u(),o&&e==null||(n.__u=n(e))}else n.current=e}catch(i){A.__e(i,t)}}function So(n,e,t){var o,i;if(A.unmount&&A.unmount(n),(o=n.ref)&&(o.current&&o.current!=n.__e||cn(o,null,e)),(o=n.__c)!=null){if(o.componentWillUnmount)try{o.componentWillUnmount()}catch(r){A.__e(r,e)}o.base=o.__P=o.__n=null}if(o=n.__k)for(i=0;i<o.length;i++)o[i]&&So(o[i],e,t||typeof n.type!="function");t||an(n.__e),n.__c=n.__=n.__e=void 0}function Qi(n,e,t){return this.constructor(n,t)}function dn(n,e,t){var o,i,r,s;e==document&&(e=document.documentElement),A.__&&A.__(n,e),i=(o=typeof t=="function")?null:t&&t.__k||e.__k,r=[],s=[],ln(e,n=(!o&&t||e).__k=Ot(Tt,null,[n]),i||wt,wt,e.namespaceURI,!o&&t?[t]:i?null:e.firstChild?Ct.call(e.childNodes):null,r,!o&&t?t:i?i.__e:e.firstChild,o,s),$o(r,n,s),n.props.children=null}Ct=kt.slice,A={__e:function(n,e,t,o){for(var i,r,s;e=e.__;)if((i=e.__c)&&!i.__)try{if((r=i.constructor)&&r.getDerivedStateFromError!=null&&(i.setState(r.getDerivedStateFromError(n)),s=i.__d),i.componentDidCatch!=null&&(i.componentDidCatch(n,o||{}),s=i.__d),s)return i.__E=i}catch(a){n=a}throw n}},go=0,zi=function(n){return n!=null&&n.constructor===void 0},he.prototype.setState=function(n,e){var t;t=this.__s!=null&&this.__s!=this.state?this.__s:this.__s=oe({},this.state),typeof n=="function"&&(n=n(oe({},t),this.props)),n&&oe(t,n),n!=null&&this.__v&&(e&&this._sb.push(e),po(this))},he.prototype.forceUpdate=function(n){this.__v&&(this.__e=!0,n&&this.__h.push(n),po(this))},he.prototype.render=Tt,de=[],bo=typeof Promise=="function"?Promise.prototype.then.bind(Promise.resolve()):setTimeout,vo=function(n,e){return n.__v.__b-e.__v.__b},$t.__r=0,nn=Math.random().toString(8),xt="__d"+nn,tt="__a"+nn,yo=/(PointerCapture)$|Capture$/i,sn=0,on=mo(!1),rn=mo(!0),ji=0;var To=function(n,e,t,o){var i;e[0]=0;for(var r=1;r<e.length;r++){var s=e[r++],a=e[r]?(e[0]|=s?1:2,t[e[r++]]):e[++r];s===3?o[0]=a:s===4?o[1]=Object.assign(o[1]||{},a):s===5?(o[1]=o[1]||{})[e[++r]]=a:s===6?o[1][e[++r]]+=a+"":s?(i=n.apply(a,To(n,a,t,["",null])),o.push(i),a[0]?e[0]|=2:(e[r-2]=0,e[r]=i)):o.push(a)}return o},Oo=new Map;function Ao(n){var e=Oo.get(this);return e||(e=new Map,Oo.set(this,e)),(e=To(this,e.get(n)||(e.set(n,e=(function(t){for(var o,i,r=1,s="",a="",d=[0],l=function(c){r===1&&(c||(s=s.replace(/^\s*\n\s*|\s*\n\s*$/g,"")))?d.push(0,c,s):r===3&&(c||s)?(d.push(3,c,s),r=2):r===2&&s==="..."&&c?d.push(4,c,0):r===2&&s&&!c?d.push(5,0,!0,s):r>=5&&((s||!c&&r===5)&&(d.push(r,0,s,i),r=6),c&&(d.push(r,c,0,i),r=6)),s=""},h=0;h<t.length;h++){h&&(r===1&&l(),l(h));for(var p=0;p<t[h].length;p++)o=t[h][p],r===1?o==="<"?(l(),d=[d],r=3):s+=o:r===4?s==="--"&&o===">"?(r=1,s=""):s=o+s[0]:a?o===a?a="":s+=o:o==='"'||o==="'"?a=o:o===">"?(l(),r=1):r&&(o==="="?(r=5,i=s,s=""):o==="/"&&(r<5||t[h][p+1]===">")?(l(),r===3&&(d=d[0]),r=d,(d=d[0]).push(2,0,r),r=0):o===" "||o==="	"||o===`
`||o==="\r"?(l(),r=2):s+=o),r===3&&s==="!--"&&(r=4,d=d[0])}return l(),d})(n)),e),arguments,[])).length>1?e:e[0]}var $=Ao.bind(Ot);var ie=(function(){if(typeof globalThis<"u")return globalThis;if(typeof global<"u")return global;if(typeof self<"u")return self;if(typeof window<"u")return window;try{return new Function("return this")()}catch{return{}}})();ie.trustedTypes===void 0&&(ie.trustedTypes={createPolicy:(n,e)=>e});var Io={configurable:!1,enumerable:!1,writable:!1};ie.FAST===void 0&&Reflect.defineProperty(ie,"FAST",Object.assign({value:Object.create(null)},Io));var Se=ie.FAST;if(Se.getById===void 0){let n=Object.create(null);Reflect.defineProperty(Se,"getById",Object.assign({value(e,t){let o=n[e];return o===void 0&&(o=t?n[e]=t():null),o}},Io))}var ue=Object.freeze([]);function At(){let n=new WeakMap;return function(e){let t=n.get(e);if(t===void 0){let o=Reflect.getPrototypeOf(e);for(;t===void 0&&o!==null;)t=n.get(o),o=Reflect.getPrototypeOf(o);t=t===void 0?[]:t.slice(0),n.set(e,t)}return t}}var hn=ie.FAST.getById(1,()=>{let n=[],e=[];function t(){if(e.length)throw e.shift()}function o(s){try{s.call()}catch(a){e.push(a),setTimeout(t,0)}}function i(){let a=0;for(;a<n.length;)if(o(n[a]),a++,a>1024){for(let d=0,l=n.length-a;d<l;d++)n[d]=n[d+a];n.length-=a,a=0}n.length=0}function r(s){n.length<1&&ie.requestAnimationFrame(i),n.push(s)}return Object.freeze({enqueue:r,process:i})}),Eo=ie.trustedTypes.createPolicy("fast-html",{createHTML:n=>n}),un=Eo,nt=`fast-${Math.random().toString(36).substring(2,8)}`,pn=`${nt}{`,It=`}${nt}`,_=Object.freeze({supportsAdoptedStyleSheets:Array.isArray(document.adoptedStyleSheets)&&"replace"in CSSStyleSheet.prototype,setHTMLPolicy(n){if(un!==Eo)throw new Error("The HTML policy can only be set once.");un=n},createHTML(n){return un.createHTML(n)},isMarker(n){return n&&n.nodeType===8&&n.data.startsWith(nt)},extractDirectiveIndexFromMarker(n){return parseInt(n.data.replace(`${nt}:`,""))},createInterpolationPlaceholder(n){return`${pn}${n}${It}`},createCustomAttributePlaceholder(n,e){return`${n}="${this.createInterpolationPlaceholder(e)}"`},createBlockPlaceholder(n){return`<!--${nt}:${n}-->`},queueUpdate:hn.enqueue,processUpdates:hn.process,nextUpdate(){return new Promise(hn.enqueue)},setAttribute(n,e,t){t==null?n.removeAttribute(e):n.setAttribute(e,t)},setBooleanAttribute(n,e,t){t?n.setAttribute(e,""):n.removeAttribute(e)},removeChildNodes(n){for(let e=n.firstChild;e!==null;e=n.firstChild)n.removeChild(e)},createTemplateWalker(n){return document.createTreeWalker(n,133,null,!1)}});var Be=class{constructor(e,t){this.sub1=void 0,this.sub2=void 0,this.spillover=void 0,this.source=e,this.sub1=t}has(e){return this.spillover===void 0?this.sub1===e||this.sub2===e:this.spillover.indexOf(e)!==-1}subscribe(e){let t=this.spillover;if(t===void 0){if(this.has(e))return;if(this.sub1===void 0){this.sub1=e;return}if(this.sub2===void 0){this.sub2=e;return}this.spillover=[this.sub1,this.sub2,e],this.sub1=void 0,this.sub2=void 0}else t.indexOf(e)===-1&&t.push(e)}unsubscribe(e){let t=this.spillover;if(t===void 0)this.sub1===e?this.sub1=void 0:this.sub2===e&&(this.sub2=void 0);else{let o=t.indexOf(e);o!==-1&&t.splice(o,1)}}notify(e){let t=this.spillover,o=this.source;if(t===void 0){let i=this.sub1,r=this.sub2;i!==void 0&&i.handleChange(o,e),r!==void 0&&r.handleChange(o,e)}else for(let i=0,r=t.length;i<r;++i)t[i].handleChange(o,e)}},Me=class{constructor(e){this.subscribers={},this.sourceSubscribers=null,this.source=e}notify(e){var t;let o=this.subscribers[e];o!==void 0&&o.notify(e),(t=this.sourceSubscribers)===null||t===void 0||t.notify(e)}subscribe(e,t){var o;if(t){let i=this.subscribers[t];i===void 0&&(this.subscribers[t]=i=new Be(this.source)),i.subscribe(e)}else this.sourceSubscribers=(o=this.sourceSubscribers)!==null&&o!==void 0?o:new Be(this.source),this.sourceSubscribers.subscribe(e)}unsubscribe(e,t){var o;if(t){let i=this.subscribers[t];i!==void 0&&i.unsubscribe(e)}else(o=this.sourceSubscribers)===null||o===void 0||o.unsubscribe(e)}};var w=Se.getById(2,()=>{let n=/(:|&&|\|\||if)/,e=new WeakMap,t=_.queueUpdate,o,i=l=>{throw new Error("Must call enableArrayObservation before observing arrays.")};function r(l){let h=l.$fastController||e.get(l);return h===void 0&&(Array.isArray(l)?h=i(l):e.set(l,h=new Me(l))),h}let s=At();class a{constructor(h){this.name=h,this.field=`_${h}`,this.callback=`${h}Changed`}getValue(h){return o!==void 0&&o.watch(h,this.name),h[this.field]}setValue(h,p){let c=this.field,u=h[c];if(u!==p){h[c]=p;let g=h[this.callback];typeof g=="function"&&g.call(h,u,p),r(h).notify(this.name)}}}class d extends Be{constructor(h,p,c=!1){super(h,p),this.binding=h,this.isVolatileBinding=c,this.needsRefresh=!0,this.needsQueue=!0,this.first=this,this.last=null,this.propertySource=void 0,this.propertyName=void 0,this.notifier=void 0,this.next=void 0}observe(h,p){this.needsRefresh&&this.last!==null&&this.disconnect();let c=o;o=this.needsRefresh?this:void 0,this.needsRefresh=this.isVolatileBinding;let u=this.binding(h,p);return o=c,u}disconnect(){if(this.last!==null){let h=this.first;for(;h!==void 0;)h.notifier.unsubscribe(this,h.propertyName),h=h.next;this.last=null,this.needsRefresh=this.needsQueue=!0}}watch(h,p){let c=this.last,u=r(h),g=c===null?this.first:{};if(g.propertySource=h,g.propertyName=p,g.notifier=u,u.subscribe(this,p),c!==null){if(!this.needsRefresh){let y;o=void 0,y=c.propertySource[c.propertyName],o=this,h===y&&(this.needsRefresh=!0)}c.next=g}this.last=g}handleChange(){this.needsQueue&&(this.needsQueue=!1,t(this))}call(){this.last!==null&&(this.needsQueue=!0,this.notify(this))}records(){let h=this.first;return{next:()=>{let p=h;return p===void 0?{value:void 0,done:!0}:(h=h.next,{value:p,done:!1})},[Symbol.iterator]:function(){return this}}}}return Object.freeze({setArrayObserverFactory(l){i=l},getNotifier:r,track(l,h){o!==void 0&&o.watch(l,h)},trackVolatile(){o!==void 0&&(o.needsRefresh=!0)},notify(l,h){r(l).notify(h)},defineProperty(l,h){typeof h=="string"&&(h=new a(h)),s(l).push(h),Reflect.defineProperty(l,h.name,{enumerable:!0,get:function(){return h.getValue(this)},set:function(p){h.setValue(this,p)}})},getAccessors:s,binding(l,h,p=this.isVolatileBinding(l)){return new d(l,h,p)},isVolatileBinding(l){return n.test(l.toString())}})});function k(n,e){w.defineProperty(n,e)}function Fo(n,e,t){return Object.assign({},t,{get:function(){return w.trackVolatile(),t.get.apply(this)}})}var Po=Se.getById(3,()=>{let n=null;return{get(){return n},set(e){n=e}}}),pe=class{constructor(){this.index=0,this.length=0,this.parent=null,this.parentContext=null}get event(){return Po.get()}get isEven(){return this.index%2===0}get isOdd(){return this.index%2!==0}get isFirst(){return this.index===0}get isInMiddle(){return!this.isFirst&&!this.isLast}get isLast(){return this.index===this.length-1}static setEvent(e){Po.set(e)}};w.defineProperty(pe.prototype,"index");w.defineProperty(pe.prototype,"length");var fe=Object.seal(new pe);var Le=class{constructor(){this.targetIndex=0}},Ne=class extends Le{constructor(){super(...arguments),this.createPlaceholder=_.createInterpolationPlaceholder}},Ve=class extends Le{constructor(e,t,o){super(),this.name=e,this.behavior=t,this.options=o}createPlaceholder(e){return _.createCustomAttributePlaceholder(this.name,e)}createBehavior(e){return new this.behavior(e,this.options)}};function Ji(n,e){this.source=n,this.context=e,this.bindingObserver===null&&(this.bindingObserver=w.binding(this.binding,this,this.isBindingVolatile)),this.updateTarget(this.bindingObserver.observe(n,e))}function Yi(n,e){this.source=n,this.context=e,this.target.addEventListener(this.targetName,this)}function Zi(){this.bindingObserver.disconnect(),this.source=null,this.context=null}function Ki(){this.bindingObserver.disconnect(),this.source=null,this.context=null;let n=this.target.$fastView;n!==void 0&&n.isComposed&&(n.unbind(),n.needsBindOnly=!0)}function er(){this.target.removeEventListener(this.targetName,this),this.source=null,this.context=null}function tr(n){_.setAttribute(this.target,this.targetName,n)}function nr(n){_.setBooleanAttribute(this.target,this.targetName,n)}function or(n){if(n==null&&(n=""),n.create){this.target.textContent="";let e=this.target.$fastView;e===void 0?e=n.create():this.target.$fastTemplate!==n&&(e.isComposed&&(e.remove(),e.unbind()),e=n.create()),e.isComposed?e.needsBindOnly&&(e.needsBindOnly=!1,e.bind(this.source,this.context)):(e.isComposed=!0,e.bind(this.source,this.context),e.insertBefore(this.target),this.target.$fastView=e,this.target.$fastTemplate=n)}else{let e=this.target.$fastView;e!==void 0&&e.isComposed&&(e.isComposed=!1,e.remove(),e.needsBindOnly?e.needsBindOnly=!1:e.unbind()),this.target.textContent=n}}function ir(n){this.target[this.targetName]=n}function rr(n){let e=this.classVersions||Object.create(null),t=this.target,o=this.version||0;if(n!=null&&n.length){let i=n.split(/\s+/);for(let r=0,s=i.length;r<s;++r){let a=i[r];a!==""&&(e[a]=o,t.classList.add(a))}}if(this.classVersions=e,this.version=o+1,o!==0){o-=1;for(let i in e)e[i]===o&&t.classList.remove(i)}}var Oe=class extends Ne{constructor(e){super(),this.binding=e,this.bind=Ji,this.unbind=Zi,this.updateTarget=tr,this.isBindingVolatile=w.isVolatileBinding(this.binding)}get targetName(){return this.originalTargetName}set targetName(e){if(this.originalTargetName=e,e!==void 0)switch(e[0]){case":":if(this.cleanedTargetName=e.substr(1),this.updateTarget=ir,this.cleanedTargetName==="innerHTML"){let t=this.binding;this.binding=(o,i)=>_.createHTML(t(o,i))}break;case"?":this.cleanedTargetName=e.substr(1),this.updateTarget=nr;break;case"@":this.cleanedTargetName=e.substr(1),this.bind=Yi,this.unbind=er;break;default:this.cleanedTargetName=e,e==="class"&&(this.updateTarget=rr);break}}targetAtContent(){this.updateTarget=or,this.unbind=Ki}createBehavior(e){return new fn(e,this.binding,this.isBindingVolatile,this.bind,this.unbind,this.updateTarget,this.cleanedTargetName)}},fn=class{constructor(e,t,o,i,r,s,a){this.source=null,this.context=null,this.bindingObserver=null,this.target=e,this.binding=t,this.isBindingVolatile=o,this.bind=i,this.unbind=r,this.updateTarget=s,this.targetName=a}handleChange(){this.updateTarget(this.bindingObserver.observe(this.source,this.context))}handleEvent(e){pe.setEvent(e);let t=this.binding(this.source,this.context);pe.setEvent(null),t!==!0&&e.preventDefault()}};var mn=null,gn=class n{addFactory(e){e.targetIndex=this.targetIndex,this.behaviorFactories.push(e)}captureContentBinding(e){e.targetAtContent(),this.addFactory(e)}reset(){this.behaviorFactories=[],this.targetIndex=-1}release(){mn=this}static borrow(e){let t=mn||new n;return t.directives=e,t.reset(),mn=null,t}};function sr(n){if(n.length===1)return n[0];let e,t=n.length,o=n.map(s=>typeof s=="string"?()=>s:(e=s.targetName||e,s.binding)),i=(s,a)=>{let d="";for(let l=0;l<t;++l)d+=o[l](s,a);return d},r=new Oe(i);return r.targetName=e,r}var ar=It.length;function Ro(n,e){let t=e.split(pn);if(t.length===1)return null;let o=[];for(let i=0,r=t.length;i<r;++i){let s=t[i],a=s.indexOf(It),d;if(a===-1)d=s;else{let l=parseInt(s.substring(0,a));o.push(n.directives[l]),d=s.substring(a+ar)}d!==""&&o.push(d)}return o}function Do(n,e,t=!1){let o=e.attributes;for(let i=0,r=o.length;i<r;++i){let s=o[i],a=s.value,d=Ro(n,a),l=null;d===null?t&&(l=new Oe(()=>a),l.targetName=s.name):l=sr(d),l!==null&&(e.removeAttributeNode(s),i--,r--,n.addFactory(l))}}function lr(n,e,t){let o=Ro(n,e.textContent);if(o!==null){let i=e;for(let r=0,s=o.length;r<s;++r){let a=o[r],d=r===0?e:i.parentNode.insertBefore(document.createTextNode(""),i.nextSibling);typeof a=="string"?d.textContent=a:(d.textContent=" ",n.captureContentBinding(a)),i=d,n.targetIndex++,d!==e&&t.nextNode()}n.targetIndex--}}function Bo(n,e){let t=n.content;document.adoptNode(t);let o=gn.borrow(e);Do(o,n,!0);let i=o.behaviorFactories;o.reset();let r=_.createTemplateWalker(t),s;for(;s=r.nextNode();)switch(o.targetIndex++,s.nodeType){case 1:Do(o,s);break;case 3:lr(o,s,r);break;case 8:_.isMarker(s)&&o.addFactory(e[_.extractDirectiveIndexFromMarker(s)])}let a=0;(_.isMarker(t.firstChild)||t.childNodes.length===1&&e.length)&&(t.insertBefore(document.createComment(""),t.firstChild),a=-1);let d=o.behaviorFactories;return o.release(),{fragment:t,viewBehaviorFactories:d,hostBehaviorFactories:i,targetOffset:a}}var bn=document.createRange(),Et=class{constructor(e,t){this.fragment=e,this.behaviors=t,this.source=null,this.context=null,this.firstChild=e.firstChild,this.lastChild=e.lastChild}appendTo(e){e.appendChild(this.fragment)}insertBefore(e){if(this.fragment.hasChildNodes())e.parentNode.insertBefore(this.fragment,e);else{let t=this.lastChild;if(e.previousSibling===t)return;let o=e.parentNode,i=this.firstChild,r;for(;i!==t;)r=i.nextSibling,o.insertBefore(i,e),i=r;o.insertBefore(t,e)}}remove(){let e=this.fragment,t=this.lastChild,o=this.firstChild,i;for(;o!==t;)i=o.nextSibling,e.appendChild(o),o=i;e.appendChild(t)}dispose(){let e=this.firstChild.parentNode,t=this.lastChild,o=this.firstChild,i;for(;o!==t;)i=o.nextSibling,e.removeChild(o),o=i;e.removeChild(t);let r=this.behaviors,s=this.source;for(let a=0,d=r.length;a<d;++a)r[a].unbind(s)}bind(e,t){let o=this.behaviors;if(this.source!==e)if(this.source!==null){let i=this.source;this.source=e,this.context=t;for(let r=0,s=o.length;r<s;++r){let a=o[r];a.unbind(i),a.bind(e,t)}}else{this.source=e,this.context=t;for(let i=0,r=o.length;i<r;++i)o[i].bind(e,t)}}unbind(){if(this.source===null)return;let e=this.behaviors,t=this.source;for(let o=0,i=e.length;o<i;++o)e[o].unbind(t);this.source=null}static disposeContiguousBatch(e){if(e.length!==0){bn.setStartBefore(e[0].firstChild),bn.setEndAfter(e[e.length-1].lastChild),bn.deleteContents();for(let t=0,o=e.length;t<o;++t){let i=e[t],r=i.behaviors,s=i.source;for(let a=0,d=r.length;a<d;++a)r[a].unbind(s)}}}};var Pt=class{constructor(e,t){this.behaviorCount=0,this.hasHostBehaviors=!1,this.fragment=null,this.targetOffset=0,this.viewBehaviorFactories=null,this.hostBehaviorFactories=null,this.html=e,this.directives=t}create(e){if(this.fragment===null){let l,h=this.html;if(typeof h=="string"){l=document.createElement("template"),l.innerHTML=_.createHTML(h);let c=l.content.firstElementChild;c!==null&&c.tagName==="TEMPLATE"&&(l=c)}else l=h;let p=Bo(l,this.directives);this.fragment=p.fragment,this.viewBehaviorFactories=p.viewBehaviorFactories,this.hostBehaviorFactories=p.hostBehaviorFactories,this.targetOffset=p.targetOffset,this.behaviorCount=this.viewBehaviorFactories.length+this.hostBehaviorFactories.length,this.hasHostBehaviors=this.hostBehaviorFactories.length>0}let t=this.fragment.cloneNode(!0),o=this.viewBehaviorFactories,i=new Array(this.behaviorCount),r=_.createTemplateWalker(t),s=0,a=this.targetOffset,d=r.nextNode();for(let l=o.length;s<l;++s){let h=o[s],p=h.targetIndex;for(;d!==null;)if(a===p){i[s]=h.createBehavior(d);break}else d=r.nextNode(),a++}if(this.hasHostBehaviors){let l=this.hostBehaviorFactories;for(let h=0,p=l.length;h<p;++h,++s)i[s]=l[h].createBehavior(e)}return new Et(t,i)}render(e,t,o){typeof t=="string"&&(t=document.getElementById(t)),o===void 0&&(o=t);let i=this.create(o);return i.bind(e,fe),i.appendTo(t),i}},cr=/([ \x09\x0a\x0c\x0d])([^\0-\x1F\x7F-\x9F "'>=/]+)([ \x09\x0a\x0c\x0d]*=[ \x09\x0a\x0c\x0d]*(?:[^ \x09\x0a\x0c\x0d"'`<>=]*|"[^"]*|'[^']*))$/;function F(n,...e){let t=[],o="";for(let i=0,r=n.length-1;i<r;++i){let s=n[i],a=e[i];if(o+=s,a instanceof Pt){let d=a;a=()=>d}if(typeof a=="function"&&(a=new Oe(a)),a instanceof Ne){let d=cr.exec(s);d!==null&&(a.targetName=d[2])}a instanceof Le?(o+=a.createPlaceholder(t.length),t.push(a)):o+=a}return o+=n[n.length-1],new Pt(o,t)}var E=class{constructor(){this.targets=new WeakSet}addStylesTo(e){this.targets.add(e)}removeStylesFrom(e){this.targets.delete(e)}isAttachedTo(e){return this.targets.has(e)}withBehaviors(...e){return this.behaviors=this.behaviors===null?e:this.behaviors.concat(e),this}};E.create=(()=>{if(_.supportsAdoptedStyleSheets){let n=new Map;return e=>new vn(e,n)}return n=>new yn(n)})();function xn(n){return n.map(e=>e instanceof E?xn(e.styles):[e]).reduce((e,t)=>e.concat(t),[])}function Mo(n){return n.map(e=>e instanceof E?e.behaviors:null).reduce((e,t)=>t===null?e:(e===null&&(e=[]),e.concat(t)),null)}var Ft=Symbol("prependToAdoptedStyleSheets");function Lo(n){let e=[],t=[];return n.forEach(o=>(o[Ft]?e:t).push(o)),{prepend:e,append:t}}var No=(n,e)=>{let{prepend:t,append:o}=Lo(e);n.adoptedStyleSheets=[...t,...n.adoptedStyleSheets,...o]},Vo=(n,e)=>{n.adoptedStyleSheets=n.adoptedStyleSheets.filter(t=>e.indexOf(t)===-1)};if(_.supportsAdoptedStyleSheets)try{document.adoptedStyleSheets.push(),document.adoptedStyleSheets.splice(),No=(n,e)=>{let{prepend:t,append:o}=Lo(e);n.adoptedStyleSheets.splice(0,0,...t),n.adoptedStyleSheets.push(...o)},Vo=(n,e)=>{for(let t of e){let o=n.adoptedStyleSheets.indexOf(t);o!==-1&&n.adoptedStyleSheets.splice(o,1)}}}catch{}var vn=class extends E{constructor(e,t){super(),this.styles=e,this.styleSheetCache=t,this._styleSheets=void 0,this.behaviors=Mo(e)}get styleSheets(){if(this._styleSheets===void 0){let e=this.styles,t=this.styleSheetCache;this._styleSheets=xn(e).map(o=>{if(o instanceof CSSStyleSheet)return o;let i=t.get(o);return i===void 0&&(i=new CSSStyleSheet,i.replaceSync(o),t.set(o,i)),i})}return this._styleSheets}addStylesTo(e){No(e,this.styleSheets),super.addStylesTo(e)}removeStylesFrom(e){Vo(e,this.styleSheets),super.removeStylesFrom(e)}},dr=0;function hr(){return`fast-style-class-${++dr}`}var yn=class extends E{constructor(e){super(),this.styles=e,this.behaviors=null,this.behaviors=Mo(e),this.styleSheets=xn(e),this.styleClass=hr()}addStylesTo(e){let t=this.styleSheets,o=this.styleClass;e=this.normalizeTarget(e);for(let i=0;i<t.length;i++){let r=document.createElement("style");r.innerHTML=t[i],r.className=o,e.append(r)}super.addStylesTo(e)}removeStylesFrom(e){e=this.normalizeTarget(e);let t=e.querySelectorAll(`.${this.styleClass}`);for(let o=0,i=t.length;o<i;++o)e.removeChild(t[o]);super.removeStylesFrom(e)}isAttachedTo(e){return super.isAttachedTo(this.normalizeTarget(e))}normalizeTarget(e){return e===document?document.body:e}};var ot=Object.freeze({locate:At()}),_n={toView(n){return n?"true":"false"},fromView(n){return!(n==null||n==="false"||n===!1||n===0)}},He={toView(n){if(n==null)return null;let e=n*1;return isNaN(e)?null:e.toString()},fromView(n){if(n==null)return null;let e=n*1;return isNaN(e)?null:e}},Dt=class n{constructor(e,t,o=t.toLowerCase(),i="reflect",r){this.guards=new Set,this.Owner=e,this.name=t,this.attribute=o,this.mode=i,this.converter=r,this.fieldName=`_${t}`,this.callbackName=`${t}Changed`,this.hasCallback=this.callbackName in e.prototype,i==="boolean"&&r===void 0&&(this.converter=_n)}setValue(e,t){let o=e[this.fieldName],i=this.converter;i!==void 0&&(t=i.fromView(t)),o!==t&&(e[this.fieldName]=t,this.tryReflectToAttribute(e),this.hasCallback&&e[this.callbackName](o,t),e.$fastController.notify(this.name))}getValue(e){return w.track(e,this.name),e[this.fieldName]}onAttributeChangedCallback(e,t){this.guards.has(e)||(this.guards.add(e),this.setValue(e,t),this.guards.delete(e))}tryReflectToAttribute(e){let t=this.mode,o=this.guards;o.has(e)||t==="fromView"||_.queueUpdate(()=>{o.add(e);let i=e[this.fieldName];switch(t){case"reflect":let r=this.converter;_.setAttribute(e,this.attribute,r!==void 0?r.toView(i):i);break;case"boolean":_.setBooleanAttribute(e,this.attribute,i);break}o.delete(e)})}static collect(e,...t){let o=[];t.push(ot.locate(e));for(let i=0,r=t.length;i<r;++i){let s=t[i];if(s!==void 0)for(let a=0,d=s.length;a<d;++a){let l=s[a];typeof l=="string"?o.push(new n(e,l)):o.push(new n(e,l.property,l.attribute,l.mode,l.converter))}}return o}};function b(n,e){let t;function o(i,r){arguments.length>1&&(t.property=r),ot.locate(i.constructor).push(t)}if(arguments.length>1){t={},o(n,e);return}return t=n===void 0?{}:n,o}var Ho={mode:"open"},zo={},wn=Se.getById(4,()=>{let n=new Map;return Object.freeze({register(e){return n.has(e.type)?!1:(n.set(e.type,e),!0)},getByType(e){return n.get(e)}})}),K=class{constructor(e,t=e.definition){typeof t=="string"&&(t={name:t}),this.type=e,this.name=t.name,this.template=t.template;let o=Dt.collect(e,t.attributes),i=new Array(o.length),r={},s={};for(let a=0,d=o.length;a<d;++a){let l=o[a];i[a]=l.attribute,r[l.name]=l,s[l.attribute]=l}this.attributes=o,this.observedAttributes=i,this.propertyLookup=r,this.attributeLookup=s,this.shadowOptions=t.shadowOptions===void 0?Ho:t.shadowOptions===null?void 0:Object.assign(Object.assign({},Ho),t.shadowOptions),this.elementOptions=t.elementOptions===void 0?zo:Object.assign(Object.assign({},zo),t.elementOptions),this.styles=t.styles===void 0?void 0:Array.isArray(t.styles)?E.create(t.styles):t.styles instanceof E?t.styles:E.create([t.styles])}get isDefined(){return!!wn.getByType(this.type)}define(e=customElements){let t=this.type;if(wn.register(this)){let o=this.attributes,i=t.prototype;for(let r=0,s=o.length;r<s;++r)w.defineProperty(i,o[r]);Reflect.defineProperty(t,"observedAttributes",{value:this.observedAttributes,enumerable:!0})}return e.get(this.name)||e.define(this.name,t,this.elementOptions),this}};K.forType=wn.getByType;var jo=new WeakMap,ur={bubbles:!0,composed:!0,cancelable:!0};function kn(n){return n.shadowRoot||jo.get(n)||null}var Rt=class n extends Me{constructor(e,t){super(e),this.boundObservables=null,this.behaviors=null,this.needsInitialization=!0,this._template=null,this._styles=null,this._isConnected=!1,this.$fastController=this,this.view=null,this.element=e,this.definition=t;let o=t.shadowOptions;if(o!==void 0){let r=e.attachShadow(o);o.mode==="closed"&&jo.set(e,r)}let i=w.getAccessors(e);if(i.length>0){let r=this.boundObservables=Object.create(null);for(let s=0,a=i.length;s<a;++s){let d=i[s].name,l=e[d];l!==void 0&&(delete e[d],r[d]=l)}}}get isConnected(){return w.track(this,"isConnected"),this._isConnected}setIsConnected(e){this._isConnected=e,w.notify(this,"isConnected")}get template(){return this._template}set template(e){this._template!==e&&(this._template=e,this.needsInitialization||this.renderTemplate(e))}get styles(){return this._styles}set styles(e){this._styles!==e&&(this._styles!==null&&this.removeStyles(this._styles),this._styles=e,!this.needsInitialization&&e!==null&&this.addStyles(e))}addStyles(e){let t=kn(this.element)||this.element.getRootNode();if(e instanceof HTMLStyleElement)t.append(e);else if(!e.isAttachedTo(t)){let o=e.behaviors;e.addStylesTo(t),o!==null&&this.addBehaviors(o)}}removeStyles(e){let t=kn(this.element)||this.element.getRootNode();if(e instanceof HTMLStyleElement)t.removeChild(e);else if(e.isAttachedTo(t)){let o=e.behaviors;e.removeStylesFrom(t),o!==null&&this.removeBehaviors(o)}}addBehaviors(e){let t=this.behaviors||(this.behaviors=new Map),o=e.length,i=[];for(let r=0;r<o;++r){let s=e[r];t.has(s)?t.set(s,t.get(s)+1):(t.set(s,1),i.push(s))}if(this._isConnected){let r=this.element;for(let s=0;s<i.length;++s)i[s].bind(r,fe)}}removeBehaviors(e,t=!1){let o=this.behaviors;if(o===null)return;let i=e.length,r=[];for(let s=0;s<i;++s){let a=e[s];if(o.has(a)){let d=o.get(a)-1;d===0||t?o.delete(a)&&r.push(a):o.set(a,d)}}if(this._isConnected){let s=this.element;for(let a=0;a<r.length;++a)r[a].unbind(s)}}onConnectedCallback(){if(this._isConnected)return;let e=this.element;this.needsInitialization?this.finishInitialization():this.view!==null&&this.view.bind(e,fe);let t=this.behaviors;if(t!==null)for(let[o]of t)o.bind(e,fe);this.setIsConnected(!0)}onDisconnectedCallback(){if(!this._isConnected)return;this.setIsConnected(!1);let e=this.view;e!==null&&e.unbind();let t=this.behaviors;if(t!==null){let o=this.element;for(let[i]of t)i.unbind(o)}}onAttributeChangedCallback(e,t,o){let i=this.definition.attributeLookup[e];i!==void 0&&i.onAttributeChangedCallback(this.element,o)}emit(e,t,o){return this._isConnected?this.element.dispatchEvent(new CustomEvent(e,Object.assign(Object.assign({detail:t},ur),o))):!1}finishInitialization(){let e=this.element,t=this.boundObservables;if(t!==null){let i=Object.keys(t);for(let r=0,s=i.length;r<s;++r){let a=i[r];e[a]=t[a]}this.boundObservables=null}let o=this.definition;this._template===null&&(this.element.resolveTemplate?this._template=this.element.resolveTemplate():o.template&&(this._template=o.template||null)),this._template!==null&&this.renderTemplate(this._template),this._styles===null&&(this.element.resolveStyles?this._styles=this.element.resolveStyles():o.styles&&(this._styles=o.styles||null)),this._styles!==null&&this.addStyles(this._styles),this.needsInitialization=!1}renderTemplate(e){let t=this.element,o=kn(t)||t;this.view!==null?(this.view.dispose(),this.view=null):this.needsInitialization||_.removeChildNodes(o),e&&(this.view=e.render(t,o,t))}static forCustomElement(e){let t=e.$fastController;if(t!==void 0)return t;let o=K.forType(e.constructor);if(o===void 0)throw new Error("Missing FASTElement definition.");return e.$fastController=new n(e,o)}};function Uo(n){return class extends n{constructor(){super(),Rt.forCustomElement(this)}$emit(e,t,o){return this.$fastController.emit(e,t,o)}connectedCallback(){this.$fastController.onConnectedCallback()}disconnectedCallback(){this.$fastController.onDisconnectedCallback()}attributeChangedCallback(e,t,o){this.$fastController.onAttributeChangedCallback(e,t,o)}}}var me=Object.assign(Uo(HTMLElement),{from(n){return Uo(n)},define(n,e){return new K(n,e).define().type}});var Te=class{createCSS(){return""}createBehavior(){}};function pr(n,e){let t=[],o="",i=[];for(let r=0,s=n.length-1;r<s;++r){o+=n[r];let a=e[r];if(a instanceof Te){let d=a.createBehavior();a=a.createCSS(),d&&i.push(d)}a instanceof E||a instanceof CSSStyleSheet?(o.trim()!==""&&(t.push(o),o=""),t.push(a)):o+=a}return o+=n[n.length-1],o.trim()!==""&&t.push(o),{styles:t,behaviors:i}}function Q(n,...e){let{styles:t,behaviors:o}=pr(n,e),i=E.create(t);return o.length&&i.withBehaviors(...o),i}var $n=class{constructor(e,t){this.target=e,this.propertyName=t}bind(e){e[this.propertyName]=this.target}unbind(){}};function z(n){return new Ve("fast-ref",$n,n)}var Cn=n=>typeof n=="function";var fr=()=>null;function qo(n){return n===void 0?fr:Cn(n)?n:()=>n}function Wo(n,e,t){let o=Cn(n)?n:()=>n,i=qo(e),r=qo(t);return(s,a)=>o(s,a)?i(s,a):r(s,a)}var Bt=class{constructor(e,t){this.target=e,this.options=t,this.source=null}bind(e){let t=this.options.property;this.shouldUpdate=w.getAccessors(e).some(o=>o.name===t),this.source=e,this.updateTarget(this.computeNodes()),this.shouldUpdate&&this.observe()}unbind(){this.updateTarget(ue),this.source=null,this.shouldUpdate&&this.disconnect()}handleEvent(){this.updateTarget(this.computeNodes())}computeNodes(){let e=this.getNodes();return this.options.filter!==void 0&&(e=e.filter(this.options.filter)),e}updateTarget(e){this.source[this.options.property]=e}};var Sn=class extends Bt{constructor(e,t){super(e,t)}observe(){this.target.addEventListener("slotchange",this)}disconnect(){this.target.removeEventListener("slotchange",this)}getNodes(){return this.target.assignedNodes(this.options)}};function ge(n){return typeof n=="string"&&(n={property:n}),new Ve("fast-slotted",Sn,n)}var be=class{handleStartContentChange(){this.startContainer.classList.toggle("start",this.start.assignedNodes().length>0)}handleEndContentChange(){this.endContainer.classList.toggle("end",this.end.assignedNodes().length>0)}},ze=(n,e)=>F`
    <span
        part="end"
        ${z("endContainer")}
        class=${t=>e.end?"end":void 0}
    >
        <slot name="end" ${z("end")} @slotchange="${t=>t.handleEndContentChange()}">
            ${e.end||""}
        </slot>
    </span>
`,je=(n,e)=>F`
    <span
        part="start"
        ${z("startContainer")}
        class="${t=>e.start?"start":void 0}"
    >
        <slot
            name="start"
            ${z("start")}
            @slotchange="${t=>t.handleStartContentChange()}"
        >
            ${e.start||""}
        </slot>
    </span>
`,ya=F`
    <span part="end" ${z("endContainer")}>
        <slot
            name="end"
            ${z("end")}
            @slotchange="${n=>n.handleEndContentChange()}"
        ></slot>
    </span>
`,xa=F`
    <span part="start" ${z("startContainer")}>
        <slot
            name="start"
            ${z("start")}
            @slotchange="${n=>n.handleStartContentChange()}"
        ></slot>
    </span>
`;function f(n,e,t,o){var i=arguments.length,r=i<3?e:o===null?o=Object.getOwnPropertyDescriptor(e,t):o,s;if(typeof Reflect=="object"&&typeof Reflect.decorate=="function")r=Reflect.decorate(n,e,t,o);else for(var a=n.length-1;a>=0;a--)(s=n[a])&&(r=(i<3?s(r):i>3?s(e,t,r):s(e,t))||r);return i>3&&r&&Object.defineProperty(e,t,r),r}var On=new Map;"metadata"in Reflect||(Reflect.metadata=function(n,e){return function(t){Reflect.defineMetadata(n,e,t)}},Reflect.defineMetadata=function(n,e,t){let o=On.get(t);o===void 0&&On.set(t,o=new Map),o.set(n,e)},Reflect.getOwnMetadata=function(n,e){let t=On.get(e);if(t!==void 0)return t.get(n)});var En=class{constructor(e,t){this.container=e,this.key=t}instance(e){return this.registerResolver(0,e)}singleton(e){return this.registerResolver(1,e)}transient(e){return this.registerResolver(2,e)}callback(e){return this.registerResolver(3,e)}cachedCallback(e){return this.registerResolver(3,oi(e))}aliasTo(e){return this.registerResolver(5,e)}registerResolver(e,t){let{container:o,key:i}=this;return this.container=this.key=void 0,o.registerResolver(i,new L(i,e,t))}};function it(n){let e=n.slice(),t=Object.keys(n),o=t.length,i;for(let r=0;r<o;++r)i=t[r],ii(i)||(e[i]=n[i]);return e}var mr=Object.freeze({none(n){throw Error(`${n.toString()} not registered, did you forget to add @singleton()?`)},singleton(n){return new L(n,1,n)},transient(n){return new L(n,2,n)}}),Tn=Object.freeze({default:Object.freeze({parentLocator:()=>null,responsibleForOwnerRequests:!1,defaultResolver:mr.singleton})}),Go=new Map;function Xo(n){return e=>Reflect.getOwnMetadata(n,e)}var Qo=null,S=Object.freeze({createContainer(n){return new rt(null,Object.assign({},Tn.default,n))},findResponsibleContainer(n){let e=n.$$container$$;return e&&e.responsibleForOwnerRequests?e:S.findParentContainer(n)},findParentContainer(n){let e=new CustomEvent(ni,{bubbles:!0,composed:!0,cancelable:!0,detail:{container:void 0}});return n.dispatchEvent(e),e.detail.container||S.getOrCreateDOMContainer()},getOrCreateDOMContainer(n,e){return n?n.$$container$$||new rt(n,Object.assign({},Tn.default,e,{parentLocator:S.findParentContainer})):Qo||(Qo=new rt(null,Object.assign({},Tn.default,e,{parentLocator:()=>null})))},getDesignParamtypes:Xo("design:paramtypes"),getAnnotationParamtypes:Xo("di:paramtypes"),getOrCreateAnnotationParamTypes(n){let e=this.getAnnotationParamtypes(n);return e===void 0&&Reflect.defineMetadata("di:paramtypes",e=[],n),e},getDependencies(n){let e=Go.get(n);if(e===void 0){let t=n.inject;if(t===void 0){let o=S.getDesignParamtypes(n),i=S.getAnnotationParamtypes(n);if(o===void 0)if(i===void 0){let r=Object.getPrototypeOf(n);typeof r=="function"&&r!==Function.prototype?e=it(S.getDependencies(r)):e=[]}else e=it(i);else if(i===void 0)e=it(o);else{e=it(o);let r=i.length,s;for(let l=0;l<r;++l)s=i[l],s!==void 0&&(e[l]=s);let a=Object.keys(i);r=a.length;let d;for(let l=0;l<r;++l)d=a[l],ii(d)||(e[d]=i[d])}}else e=it(t);Go.set(n,e)}return e},defineProperty(n,e,t,o=!1){let i=`$di_${e}`;Reflect.defineProperty(n,e,{get:function(){let r=this[i];if(r===void 0&&(r=(this instanceof HTMLElement?S.findResponsibleContainer(this):S.getOrCreateDOMContainer()).get(t),this[i]=r,o&&this instanceof me)){let a=this.$fastController,d=()=>{let h=S.findResponsibleContainer(this).get(t),p=this[i];h!==p&&(this[i]=r,a.notify(e))};a.subscribe({handleChange:d},"isConnected")}return r}})},createInterface(n,e){let t=typeof n=="function"?n:e,o=typeof n=="string"?n:n&&"friendlyName"in n&&n.friendlyName||Ko,i=typeof n=="string"?!1:n&&"respectConnection"in n&&n.respectConnection||!1,r=function(s,a,d){if(s==null||new.target!==void 0)throw new Error(`No registration for interface: '${r.friendlyName}'`);if(a)S.defineProperty(s,a,r,i);else{let l=S.getOrCreateAnnotationParamTypes(s);l[d]=r}};return r.$isInterface=!0,r.friendlyName=o??"(anonymous)",t!=null&&(r.register=function(s,a){return t(new En(s,a??r))}),r.toString=function(){return`InterfaceSymbol<${r.friendlyName}>`},r},inject(...n){return function(e,t,o){if(typeof o=="number"){let i=S.getOrCreateAnnotationParamTypes(e),r=n[0];r!==void 0&&(i[o]=r)}else if(t)S.defineProperty(e,t,n[0]);else{let i=o?S.getOrCreateAnnotationParamTypes(o.value):S.getOrCreateAnnotationParamTypes(e),r;for(let s=0;s<n.length;++s)r=n[s],r!==void 0&&(i[s]=r)}}},transient(n){return n.register=function(t){return Ae.transient(n,n).register(t)},n.registerInRequestor=!1,n},singleton(n,e=br){return n.register=function(o){return Ae.singleton(n,n).register(o)},n.registerInRequestor=e.scoped,n}}),gr=S.createInterface("Container");function Vt(n){return function(e){let t=function(o,i,r){S.inject(t)(o,i,r)};return t.$isResolver=!0,t.resolve=function(o,i){return n(e,o,i)},t}}var $a=S.inject;var br={scoped:!1};function vr(n){return function(e,t){t=!!t;let o=function(i,r,s){S.inject(o)(i,r,s)};return o.$isResolver=!0,o.resolve=function(i,r){return n(e,i,r,t)},o}}var Ca=vr((n,e,t,o)=>t.getAll(n,o)),Sa=Vt((n,e,t)=>()=>t.get(n)),Oa=Vt((n,e,t)=>{if(t.has(n,!0))return t.get(n)});function Fn(n,e,t){S.inject(Fn)(n,e,t)}Fn.$isResolver=!0;Fn.resolve=()=>{};var Ta=Vt((n,e,t)=>{let o=ti(n,e),i=new L(n,0,o);return t.registerResolver(n,i),o}),Aa=Vt((n,e,t)=>ti(n,e));function ti(n,e){return e.getFactory(n).construct(e)}var L=class{constructor(e,t,o){this.key=e,this.strategy=t,this.state=o,this.resolving=!1}get $isResolver(){return!0}register(e){return e.registerResolver(this.key,this)}resolve(e,t){switch(this.strategy){case 0:return this.state;case 1:{if(this.resolving)throw new Error(`Cyclic dependency found: ${this.state.name}`);return this.resolving=!0,this.state=e.getFactory(this.state).construct(t),this.strategy=0,this.resolving=!1,this.state}case 2:{let o=e.getFactory(this.state);if(o===null)throw new Error(`Resolver for ${String(this.key)} returned a null factory`);return o.construct(t)}case 3:return this.state(e,t,this);case 4:return this.state[0].resolve(e,t);case 5:return t.get(this.state);default:throw new Error(`Invalid resolver strategy specified: ${this.strategy}.`)}}getFactory(e){var t,o,i;switch(this.strategy){case 1:case 2:return e.getFactory(this.state);case 5:return(i=(o=(t=e.getResolver(this.state))===null||t===void 0?void 0:t.getFactory)===null||o===void 0?void 0:o.call(t,e))!==null&&i!==void 0?i:null;default:return null}}};function Jo(n){return this.get(n)}function yr(n,e){return e(n)}var Pn=class{constructor(e,t){this.Type=e,this.dependencies=t,this.transformers=null}construct(e,t){let o;return t===void 0?o=new this.Type(...this.dependencies.map(Jo,e)):o=new this.Type(...this.dependencies.map(Jo,e),...t),this.transformers==null?o:this.transformers.reduce(yr,o)}registerTransformer(e){(this.transformers||(this.transformers=[])).push(e)}},xr={$isResolver:!0,resolve(n,e){return e}};function Nt(n){return typeof n.register=="function"}function _r(n){return Nt(n)&&typeof n.registerInRequestor=="boolean"}function Yo(n){return _r(n)&&n.registerInRequestor}function wr(n){return n.prototype!==void 0}var kr=new Set(["Array","ArrayBuffer","Boolean","DataView","Date","Error","EvalError","Float32Array","Float64Array","Function","Int8Array","Int16Array","Int32Array","Map","Number","Object","Promise","RangeError","ReferenceError","RegExp","Set","SharedArrayBuffer","String","SyntaxError","TypeError","Uint8Array","Uint8ClampedArray","Uint16Array","Uint32Array","URIError","WeakMap","WeakSet"]),ni="__DI_LOCATE_PARENT__",An=new Map,rt=class n{constructor(e,t){this.owner=e,this.config=t,this._parent=void 0,this.registerDepth=0,this.context=null,e!==null&&(e.$$container$$=this),this.resolvers=new Map,this.resolvers.set(gr,xr),e instanceof Node&&e.addEventListener(ni,o=>{o.composedPath()[0]!==this.owner&&(o.detail.container=this,o.stopImmediatePropagation())})}get parent(){return this._parent===void 0&&(this._parent=this.config.parentLocator(this.owner)),this._parent}get depth(){return this.parent===null?0:this.parent.depth+1}get responsibleForOwnerRequests(){return this.config.responsibleForOwnerRequests}registerWithContext(e,...t){return this.context=e,this.register(...t),this.context=null,this}register(...e){if(++this.registerDepth===100)throw new Error("Unable to autoregister dependency");let t,o,i,r,s,a=this.context;for(let d=0,l=e.length;d<l;++d)if(t=e[d],!!ei(t))if(Nt(t))t.register(this,a);else if(wr(t))Ae.singleton(t,t).register(this);else for(o=Object.keys(t),r=0,s=o.length;r<s;++r)i=t[o[r]],ei(i)&&(Nt(i)?i.register(this,a):this.register(i));return--this.registerDepth,this}registerResolver(e,t){Mt(e);let o=this.resolvers,i=o.get(e);return i==null?o.set(e,t):i instanceof L&&i.strategy===4?i.state.push(t):o.set(e,new L(e,4,[i,t])),t}registerTransformer(e,t){let o=this.getResolver(e);if(o==null)return!1;if(o.getFactory){let i=o.getFactory(this);return i==null?!1:(i.registerTransformer(t),!0)}return!1}getResolver(e,t=!0){if(Mt(e),e.resolve!==void 0)return e;let o=this,i;for(;o!=null;)if(i=o.resolvers.get(e),i==null){if(o.parent==null){let r=Yo(e)?this:o;return t?this.jitRegister(e,r):null}o=o.parent}else return i;return null}has(e,t=!1){return this.resolvers.has(e)?!0:t&&this.parent!=null?this.parent.has(e,!0):!1}get(e){if(Mt(e),e.$isResolver)return e.resolve(this,this);let t=this,o;for(;t!=null;)if(o=t.resolvers.get(e),o==null){if(t.parent==null){let i=Yo(e)?this:t;return o=this.jitRegister(e,i),o.resolve(t,this)}t=t.parent}else return o.resolve(t,this);throw new Error(`Unable to resolve key: ${String(e)}`)}getAll(e,t=!1){Mt(e);let o=this,i=o,r;if(t){let s=ue;for(;i!=null;)r=i.resolvers.get(e),r!=null&&(s=s.concat(Zo(r,i,o))),i=i.parent;return s}else for(;i!=null;)if(r=i.resolvers.get(e),r==null){if(i=i.parent,i==null)return ue}else return Zo(r,i,o);return ue}getFactory(e){let t=An.get(e);if(t===void 0){if($r(e))throw new Error(`${e.name} is a native function and therefore cannot be safely constructed by DI. If this is intentional, please use a callback or cachedCallback resolver.`);An.set(e,t=new Pn(e,S.getDependencies(e)))}return t}registerFactory(e,t){An.set(e,t)}createChild(e){return new n(null,Object.assign({},this.config,e,{parentLocator:()=>this}))}jitRegister(e,t){if(typeof e!="function")throw new Error(`Attempted to jitRegister something that is not a constructor: '${e}'. Did you forget to register this dependency?`);if(kr.has(e.name))throw new Error(`Attempted to jitRegister an intrinsic type: ${e.name}. Did you forget to add @inject(Key)`);if(Nt(e)){let o=e.register(t);if(!(o instanceof Object)||o.resolve==null){let i=t.resolvers.get(e);if(i!=null)return i;throw new Error("A valid resolver was not returned from the static register method")}return o}else{if(e.$isInterface)throw new Error(`Attempted to jitRegister an interface: ${e.friendlyName}`);{let o=this.config.defaultResolver(e,t);return t.resolvers.set(e,o),o}}}},In=new WeakMap;function oi(n){return function(e,t,o){if(In.has(o))return In.get(o);let i=n(e,t,o);return In.set(o,i),i}}var Ae=Object.freeze({instance(n,e){return new L(n,0,e)},singleton(n,e){return new L(n,1,e)},transient(n,e){return new L(n,2,e)},callback(n,e){return new L(n,3,e)},cachedCallback(n,e){return new L(n,3,oi(e))},aliasTo(n,e){return new L(e,5,n)}});function Mt(n){if(n==null)throw new Error("key/value cannot be null or undefined. Are you trying to inject/register something that doesn't exist with DI?")}function Zo(n,e,t){if(n instanceof L&&n.strategy===4){let o=n.state,i=o.length,r=new Array(i);for(;i--;)r[i]=o[i].resolve(e,t);return r}return[n.resolve(e,t)]}var Ko="(anonymous)";function ei(n){return typeof n=="object"&&n!==null||typeof n=="function"}var $r=(function(){let n=new WeakMap,e=!1,t="",o=0;return function(i){return e=n.get(i),e===void 0&&(t=i.toString(),o=t.length,e=o>=29&&o<=100&&t.charCodeAt(o-1)===125&&t.charCodeAt(o-2)<=32&&t.charCodeAt(o-3)===93&&t.charCodeAt(o-4)===101&&t.charCodeAt(o-5)===100&&t.charCodeAt(o-6)===111&&t.charCodeAt(o-7)===99&&t.charCodeAt(o-8)===32&&t.charCodeAt(o-9)===101&&t.charCodeAt(o-10)===118&&t.charCodeAt(o-11)===105&&t.charCodeAt(o-12)===116&&t.charCodeAt(o-13)===97&&t.charCodeAt(o-14)===110&&t.charCodeAt(o-15)===88,n.set(i,e)),e}})(),Lt={};function ii(n){switch(typeof n){case"number":return n>=0&&(n|0)===n;case"string":{let e=Lt[n];if(e!==void 0)return e;let t=n.length;if(t===0)return Lt[n]=!1;let o=0;for(let i=0;i<t;++i)if(o=n.charCodeAt(i),i===0&&o===48&&t>1||o<48||o>57)return Lt[n]=!1;return Lt[n]=!0}default:return!1}}function ri(n){return`${n.toLowerCase()}:presentation`}var Ht=new Map,jt=Object.freeze({define(n,e,t){let o=ri(n);Ht.get(o)===void 0?Ht.set(o,e):Ht.set(o,!1),t.register(Ae.instance(o,e))},forTag(n,e){let t=ri(n),o=Ht.get(t);return o===!1?S.findResponsibleContainer(e).get(t):o||null}}),zt=class{constructor(e,t){this.template=e||null,this.styles=t===void 0?null:Array.isArray(t)?E.create(t):t instanceof E?t:E.create([t])}applyTo(e){let t=e.$fastController;t.template===null&&(t.template=this.template),t.styles===null&&(t.styles=this.styles)}};var D=class n extends me{constructor(){super(...arguments),this._presentation=void 0}get $presentation(){return this._presentation===void 0&&(this._presentation=jt.forTag(this.tagName,this)),this._presentation}templateChanged(){this.template!==void 0&&(this.$fastController.template=this.template)}stylesChanged(){this.styles!==void 0&&(this.$fastController.styles=this.styles)}connectedCallback(){this.$presentation!==null&&this.$presentation.applyTo(this),super.connectedCallback()}static compose(e){return(t={})=>new Dn(this===n?class extends n{}:this,e,t)}};f([k],D.prototype,"template",void 0);f([k],D.prototype,"styles",void 0);function st(n,e,t){return typeof n=="function"?n(e,t):n}var Dn=class{constructor(e,t,o){this.type=e,this.elementDefinition=t,this.overrideDefinition=o,this.definition=Object.assign(Object.assign({},this.elementDefinition),this.overrideDefinition)}register(e,t){let o=this.definition,i=this.overrideDefinition,s=`${o.prefix||t.elementPrefix}-${o.baseName}`;t.tryDefineElement({name:s,type:this.type,baseClass:this.elementDefinition.baseClass,callback:a=>{let d=new zt(st(o.template,a,o),st(o.styles,a,o));a.definePresentation(d);let l=st(o.shadowOptions,a,o);a.shadowRootMode&&(l?i.shadowOptions||(l.mode=a.shadowRootMode):l!==null&&(l={mode:a.shadowRootMode})),a.defineElement({elementOptions:st(o.elementOptions,a,o),shadowOptions:l,attributes:st(o.attributes,a,o)})}})}};function W(n,...e){let t=ot.locate(n);e.forEach(o=>{Object.getOwnPropertyNames(o.prototype).forEach(r=>{r!=="constructor"&&Object.defineProperty(n.prototype,r,Object.getOwnPropertyDescriptor(o.prototype,r))}),ot.locate(o).forEach(r=>t.push(r))})}function si(n,e){let t=n.length;for(;t--;)if(e(n[t],t,n))return t;return-1}function ai(){return!!(typeof window<"u"&&window.document&&window.document.createElement)}function li(...n){return n.every(e=>e instanceof HTMLElement)}function Cr(){let n=document.querySelector('meta[property="csp-nonce"]');return n?n.getAttribute("content"):null}var Ie;function ci(){if(typeof Ie=="boolean")return Ie;if(!ai())return Ie=!1,Ie;let n=document.createElement("style"),e=Cr();e!==null&&n.setAttribute("nonce",e),document.head.appendChild(n);try{n.sheet.insertRule("foo:focus-visible {color:inherit}",0),Ie=!0}catch{Ie=!1}finally{document.head.removeChild(n)}return Ie}var di;(function(n){n[n.alt=18]="alt",n[n.arrowDown=40]="arrowDown",n[n.arrowLeft=37]="arrowLeft",n[n.arrowRight=39]="arrowRight",n[n.arrowUp=38]="arrowUp",n[n.back=8]="back",n[n.backSlash=220]="backSlash",n[n.break=19]="break",n[n.capsLock=20]="capsLock",n[n.closeBracket=221]="closeBracket",n[n.colon=186]="colon",n[n.colon2=59]="colon2",n[n.comma=188]="comma",n[n.ctrl=17]="ctrl",n[n.delete=46]="delete",n[n.end=35]="end",n[n.enter=13]="enter",n[n.equals=187]="equals",n[n.equals2=61]="equals2",n[n.equals3=107]="equals3",n[n.escape=27]="escape",n[n.forwardSlash=191]="forwardSlash",n[n.function1=112]="function1",n[n.function10=121]="function10",n[n.function11=122]="function11",n[n.function12=123]="function12",n[n.function2=113]="function2",n[n.function3=114]="function3",n[n.function4=115]="function4",n[n.function5=116]="function5",n[n.function6=117]="function6",n[n.function7=118]="function7",n[n.function8=119]="function8",n[n.function9=120]="function9",n[n.home=36]="home",n[n.insert=45]="insert",n[n.menu=93]="menu",n[n.minus=189]="minus",n[n.minus2=109]="minus2",n[n.numLock=144]="numLock",n[n.numPad0=96]="numPad0",n[n.numPad1=97]="numPad1",n[n.numPad2=98]="numPad2",n[n.numPad3=99]="numPad3",n[n.numPad4=100]="numPad4",n[n.numPad5=101]="numPad5",n[n.numPad6=102]="numPad6",n[n.numPad7=103]="numPad7",n[n.numPad8=104]="numPad8",n[n.numPad9=105]="numPad9",n[n.numPadDivide=111]="numPadDivide",n[n.numPadDot=110]="numPadDot",n[n.numPadMinus=109]="numPadMinus",n[n.numPadMultiply=106]="numPadMultiply",n[n.numPadPlus=107]="numPadPlus",n[n.openBracket=219]="openBracket",n[n.pageDown=34]="pageDown",n[n.pageUp=33]="pageUp",n[n.period=190]="period",n[n.print=44]="print",n[n.quote=222]="quote",n[n.scrollLock=145]="scrollLock",n[n.shift=16]="shift",n[n.space=32]="space",n[n.tab=9]="tab",n[n.tilde=192]="tilde",n[n.windowsLeft=91]="windowsLeft",n[n.windowsOpera=219]="windowsOpera",n[n.windowsRight=92]="windowsRight"})(di||(di={}));var Ue="ArrowDown";var qe="ArrowUp",We="Enter",Ge="Escape",Xe="Home",Qe="End";var ve=" ",Je="Tab";function at(n,e,t=0){return[e,t]=[e,t].sort((o,i)=>o-i),e<=n&&n<t}var Sr=0;function Ut(n=""){return`${n}${Sr++}`}var O=class{};f([b({attribute:"aria-atomic"})],O.prototype,"ariaAtomic",void 0);f([b({attribute:"aria-busy"})],O.prototype,"ariaBusy",void 0);f([b({attribute:"aria-controls"})],O.prototype,"ariaControls",void 0);f([b({attribute:"aria-current"})],O.prototype,"ariaCurrent",void 0);f([b({attribute:"aria-describedby"})],O.prototype,"ariaDescribedby",void 0);f([b({attribute:"aria-details"})],O.prototype,"ariaDetails",void 0);f([b({attribute:"aria-disabled"})],O.prototype,"ariaDisabled",void 0);f([b({attribute:"aria-errormessage"})],O.prototype,"ariaErrormessage",void 0);f([b({attribute:"aria-flowto"})],O.prototype,"ariaFlowto",void 0);f([b({attribute:"aria-haspopup"})],O.prototype,"ariaHaspopup",void 0);f([b({attribute:"aria-hidden"})],O.prototype,"ariaHidden",void 0);f([b({attribute:"aria-invalid"})],O.prototype,"ariaInvalid",void 0);f([b({attribute:"aria-keyshortcuts"})],O.prototype,"ariaKeyshortcuts",void 0);f([b({attribute:"aria-label"})],O.prototype,"ariaLabel",void 0);f([b({attribute:"aria-labelledby"})],O.prototype,"ariaLabelledby",void 0);f([b({attribute:"aria-live"})],O.prototype,"ariaLive",void 0);f([b({attribute:"aria-owns"})],O.prototype,"ariaOwns",void 0);f([b({attribute:"aria-relevant"})],O.prototype,"ariaRelevant",void 0);f([b({attribute:"aria-roledescription"})],O.prototype,"ariaRoledescription",void 0);var hi=(n,e)=>F`
    <template class="${t=>t.circular?"circular":""}">
        <div class="control" part="control" style="${t=>t.generateBadgeStyle()}">
            <slot></slot>
        </div>
    </template>
`;var Ee=class extends D{constructor(){super(...arguments),this.generateBadgeStyle=()=>{if(!this.fill&&!this.color)return;let e=`background-color: var(--badge-fill-${this.fill});`,t=`color: var(--badge-color-${this.color});`;return this.fill&&!this.color?e:this.color&&!this.fill?t:`${t} ${e}`}}};f([b({attribute:"fill"})],Ee.prototype,"fill",void 0);f([b({attribute:"color"})],Ee.prototype,"color",void 0);f([b({mode:"boolean"})],Ee.prototype,"circular",void 0);var ui="form-associated-proxy",pi="ElementInternals",fi=pi in window&&"setFormValue"in window[pi].prototype,mi=new WeakMap;function lt(n){let e=class extends n{constructor(...t){super(...t),this.dirtyValue=!1,this.disabled=!1,this.proxyEventsToBlock=["change","click"],this.proxyInitialized=!1,this.required=!1,this.initialValue=this.initialValue||"",this.elementInternals||(this.formResetCallback=this.formResetCallback.bind(this))}static get formAssociated(){return fi}get validity(){return this.elementInternals?this.elementInternals.validity:this.proxy.validity}get form(){return this.elementInternals?this.elementInternals.form:this.proxy.form}get validationMessage(){return this.elementInternals?this.elementInternals.validationMessage:this.proxy.validationMessage}get willValidate(){return this.elementInternals?this.elementInternals.willValidate:this.proxy.willValidate}get labels(){if(this.elementInternals)return Object.freeze(Array.from(this.elementInternals.labels));if(this.proxy instanceof HTMLElement&&this.proxy.ownerDocument&&this.id){let t=this.proxy.labels,o=Array.from(this.proxy.getRootNode().querySelectorAll(`[for='${this.id}']`)),i=t?o.concat(Array.from(t)):o;return Object.freeze(i)}else return ue}valueChanged(t,o){this.dirtyValue=!0,this.proxy instanceof HTMLElement&&(this.proxy.value=this.value),this.currentValue=this.value,this.setFormValue(this.value),this.validate()}currentValueChanged(){this.value=this.currentValue}initialValueChanged(t,o){this.dirtyValue||(this.value=this.initialValue,this.dirtyValue=!1)}disabledChanged(t,o){this.proxy instanceof HTMLElement&&(this.proxy.disabled=this.disabled),_.queueUpdate(()=>this.classList.toggle("disabled",this.disabled))}nameChanged(t,o){this.proxy instanceof HTMLElement&&(this.proxy.name=this.name)}requiredChanged(t,o){this.proxy instanceof HTMLElement&&(this.proxy.required=this.required),_.queueUpdate(()=>this.classList.toggle("required",this.required)),this.validate()}get elementInternals(){if(!fi)return null;let t=mi.get(this);return t||(t=this.attachInternals(),mi.set(this,t)),t}connectedCallback(){super.connectedCallback(),this.addEventListener("keypress",this._keypressHandler),this.value||(this.value=this.initialValue,this.dirtyValue=!1),this.elementInternals||(this.attachProxy(),this.form&&this.form.addEventListener("reset",this.formResetCallback))}disconnectedCallback(){super.disconnectedCallback(),this.proxyEventsToBlock.forEach(t=>this.proxy.removeEventListener(t,this.stopPropagation)),!this.elementInternals&&this.form&&this.form.removeEventListener("reset",this.formResetCallback)}checkValidity(){return this.elementInternals?this.elementInternals.checkValidity():this.proxy.checkValidity()}reportValidity(){return this.elementInternals?this.elementInternals.reportValidity():this.proxy.reportValidity()}setValidity(t,o,i){this.elementInternals?this.elementInternals.setValidity(t,o,i):typeof o=="string"&&this.proxy.setCustomValidity(o)}formDisabledCallback(t){this.disabled=t}formResetCallback(){this.value=this.initialValue,this.dirtyValue=!1}attachProxy(){var t;this.proxyInitialized||(this.proxyInitialized=!0,this.proxy.style.display="none",this.proxyEventsToBlock.forEach(o=>this.proxy.addEventListener(o,this.stopPropagation)),this.proxy.disabled=this.disabled,this.proxy.required=this.required,typeof this.name=="string"&&(this.proxy.name=this.name),typeof this.value=="string"&&(this.proxy.value=this.value),this.proxy.setAttribute("slot",ui),this.proxySlot=document.createElement("slot"),this.proxySlot.setAttribute("name",ui)),(t=this.shadowRoot)===null||t===void 0||t.appendChild(this.proxySlot),this.appendChild(this.proxy)}detachProxy(){var t;this.removeChild(this.proxy),(t=this.shadowRoot)===null||t===void 0||t.removeChild(this.proxySlot)}validate(t){this.proxy instanceof HTMLElement&&this.setValidity(this.proxy.validity,this.proxy.validationMessage,t)}setFormValue(t,o){this.elementInternals&&this.elementInternals.setFormValue(t,o||t)}_keypressHandler(t){switch(t.key){case We:if(this.form instanceof HTMLFormElement){let o=this.form.querySelector("[type=submit]");o?.click()}break}}stopPropagation(t){t.stopPropagation()}};return b({mode:"boolean"})(e.prototype,"disabled"),b({mode:"fromView",attribute:"value"})(e.prototype,"initialValue"),b({attribute:"current-value"})(e.prototype,"currentValue"),b(e.prototype,"name"),b({mode:"boolean"})(e.prototype,"required"),k(e.prototype,"value"),e}function gi(n){class e extends lt(n){}class t extends e{constructor(...i){super(i),this.dirtyChecked=!1,this.checkedAttribute=!1,this.checked=!1,this.dirtyChecked=!1}checkedAttributeChanged(){this.defaultChecked=this.checkedAttribute}defaultCheckedChanged(){this.dirtyChecked||(this.checked=this.defaultChecked,this.dirtyChecked=!1)}checkedChanged(i,r){this.dirtyChecked||(this.dirtyChecked=!0),this.currentChecked=this.checked,this.updateForm(),this.proxy instanceof HTMLInputElement&&(this.proxy.checked=this.checked),i!==void 0&&this.$emit("change"),this.validate()}currentCheckedChanged(i,r){this.checked=this.currentChecked}updateForm(){let i=this.checked?this.value:null;this.setFormValue(i,i)}connectedCallback(){super.connectedCallback(),this.updateForm()}formResetCallback(){super.formResetCallback(),this.checked=!!this.checkedAttribute,this.dirtyChecked=!1}}return b({attribute:"checked",mode:"boolean"})(t.prototype,"checkedAttribute"),b({attribute:"current-checked",converter:_n})(t.prototype,"currentChecked"),k(t.prototype,"defaultChecked"),k(t.prototype,"checked"),t}var bi=(n,e)=>F`
    <template
        role="checkbox"
        aria-checked="${t=>t.checked}"
        aria-required="${t=>t.required}"
        aria-disabled="${t=>t.disabled}"
        aria-readonly="${t=>t.readOnly}"
        tabindex="${t=>t.disabled?null:0}"
        @keypress="${(t,o)=>t.keypressHandler(o.event)}"
        @click="${(t,o)=>t.clickHandler(o.event)}"
        class="${t=>t.readOnly?"readonly":""} ${t=>t.checked?"checked":""} ${t=>t.indeterminate?"indeterminate":""}"
    >
        <div part="control" class="control">
            <slot name="checked-indicator">
                ${e.checkedIndicator||""}
            </slot>
            <slot name="indeterminate-indicator">
                ${e.indeterminateIndicator||""}
            </slot>
        </div>
        <label
            part="label"
            class="${t=>t.defaultSlottedNodes&&t.defaultSlottedNodes.length?"label":"label label__hidden"}"
        >
            <slot ${ge("defaultSlottedNodes")}></slot>
        </label>
    </template>
`;var Rn=class extends D{},qt=class extends gi(Rn){constructor(){super(...arguments),this.proxy=document.createElement("input")}};var Pe=class extends qt{constructor(){super(),this.initialValue="on",this.indeterminate=!1,this.keypressHandler=e=>{this.readOnly||e.key===ve&&(this.indeterminate&&(this.indeterminate=!1),this.checked=!this.checked)},this.clickHandler=e=>{!this.disabled&&!this.readOnly&&(this.indeterminate&&(this.indeterminate=!1),this.checked=!this.checked)},this.proxy.setAttribute("type","checkbox")}readOnlyChanged(){this.proxy instanceof HTMLInputElement&&(this.proxy.readOnly=this.readOnly)}};f([b({attribute:"readonly",mode:"boolean"})],Pe.prototype,"readOnly",void 0);f([k],Pe.prototype,"defaultSlottedNodes",void 0);f([k],Pe.prototype,"indeterminate",void 0);function Bn(n){return li(n)&&(n.getAttribute("role")==="option"||n instanceof HTMLOptionElement)}var G=class extends D{constructor(e,t,o,i){super(),this.defaultSelected=!1,this.dirtySelected=!1,this.selected=this.defaultSelected,this.dirtyValue=!1,e&&(this.textContent=e),t&&(this.initialValue=t),o&&(this.defaultSelected=o),i&&(this.selected=i),this.proxy=new Option(`${this.textContent}`,this.initialValue,this.defaultSelected,this.selected),this.proxy.disabled=this.disabled}checkedChanged(e,t){if(typeof t=="boolean"){this.ariaChecked=t?"true":"false";return}this.ariaChecked=null}contentChanged(e,t){this.proxy instanceof HTMLOptionElement&&(this.proxy.textContent=this.textContent),this.$emit("contentchange",null,{bubbles:!0})}defaultSelectedChanged(){this.dirtySelected||(this.selected=this.defaultSelected,this.proxy instanceof HTMLOptionElement&&(this.proxy.selected=this.defaultSelected))}disabledChanged(e,t){this.ariaDisabled=this.disabled?"true":"false",this.proxy instanceof HTMLOptionElement&&(this.proxy.disabled=this.disabled)}selectedAttributeChanged(){this.defaultSelected=this.selectedAttribute,this.proxy instanceof HTMLOptionElement&&(this.proxy.defaultSelected=this.defaultSelected)}selectedChanged(){this.ariaSelected=this.selected?"true":"false",this.dirtySelected||(this.dirtySelected=!0),this.proxy instanceof HTMLOptionElement&&(this.proxy.selected=this.selected)}initialValueChanged(e,t){this.dirtyValue||(this.value=this.initialValue,this.dirtyValue=!1)}get label(){var e;return(e=this.value)!==null&&e!==void 0?e:this.text}get text(){var e,t;return(t=(e=this.textContent)===null||e===void 0?void 0:e.replace(/\s+/g," ").trim())!==null&&t!==void 0?t:""}set value(e){let t=`${e??""}`;this._value=t,this.dirtyValue=!0,this.proxy instanceof HTMLOptionElement&&(this.proxy.value=t),w.notify(this,"value")}get value(){var e;return w.track(this,"value"),(e=this._value)!==null&&e!==void 0?e:this.text}get form(){return this.proxy?this.proxy.form:null}};f([k],G.prototype,"checked",void 0);f([k],G.prototype,"content",void 0);f([k],G.prototype,"defaultSelected",void 0);f([b({mode:"boolean"})],G.prototype,"disabled",void 0);f([b({attribute:"selected",mode:"boolean"})],G.prototype,"selectedAttribute",void 0);f([k],G.prototype,"selected",void 0);f([b({attribute:"value",mode:"fromView"})],G.prototype,"initialValue",void 0);var ye=class{};f([k],ye.prototype,"ariaChecked",void 0);f([k],ye.prototype,"ariaPosInSet",void 0);f([k],ye.prototype,"ariaSelected",void 0);f([k],ye.prototype,"ariaSetSize",void 0);W(ye,O);W(G,be,ye);var R=class n extends D{constructor(){super(...arguments),this._options=[],this.selectedIndex=-1,this.selectedOptions=[],this.shouldSkipFocus=!1,this.typeaheadBuffer="",this.typeaheadExpired=!0,this.typeaheadTimeout=-1}get firstSelectedOption(){var e;return(e=this.selectedOptions[0])!==null&&e!==void 0?e:null}get hasSelectableOptions(){return this.options.length>0&&!this.options.every(e=>e.disabled)}get length(){var e,t;return(t=(e=this.options)===null||e===void 0?void 0:e.length)!==null&&t!==void 0?t:0}get options(){return w.track(this,"options"),this._options}set options(e){this._options=e,w.notify(this,"options")}get typeAheadExpired(){return this.typeaheadExpired}set typeAheadExpired(e){this.typeaheadExpired=e}clickHandler(e){let t=e.target.closest("option,[role=option]");if(t&&!t.disabled)return this.selectedIndex=this.options.indexOf(t),!0}focusAndScrollOptionIntoView(e=this.firstSelectedOption){this.contains(document.activeElement)&&e!==null&&(e.focus(),requestAnimationFrame(()=>{e.scrollIntoView({block:"nearest"})}))}focusinHandler(e){!this.shouldSkipFocus&&e.target===e.currentTarget&&(this.setSelectedOptions(),this.focusAndScrollOptionIntoView()),this.shouldSkipFocus=!1}getTypeaheadMatches(){let e=this.typeaheadBuffer.replace(/[.*+\-?^${}()|[\]\\]/g,"\\$&"),t=new RegExp(`^${e}`,"gi");return this.options.filter(o=>o.text.trim().match(t))}getSelectableIndex(e=this.selectedIndex,t){let o=e>t?-1:e<t?1:0,i=e+o,r=null;switch(o){case-1:{r=this.options.reduceRight((s,a,d)=>!s&&!a.disabled&&d<i?a:s,r);break}case 1:{r=this.options.reduce((s,a,d)=>!s&&!a.disabled&&d>i?a:s,r);break}}return this.options.indexOf(r)}handleChange(e,t){t==="selected"&&(n.slottedOptionFilter(e)&&(this.selectedIndex=this.options.indexOf(e)),this.setSelectedOptions())}handleTypeAhead(e){this.typeaheadTimeout&&window.clearTimeout(this.typeaheadTimeout),this.typeaheadTimeout=window.setTimeout(()=>this.typeaheadExpired=!0,n.TYPE_AHEAD_TIMEOUT_MS),!(e.length>1)&&(this.typeaheadBuffer=`${this.typeaheadExpired?"":this.typeaheadBuffer}${e}`)}keydownHandler(e){if(this.disabled)return!0;this.shouldSkipFocus=!1;let t=e.key;switch(t){case Xe:{e.shiftKey||(e.preventDefault(),this.selectFirstOption());break}case Ue:{e.shiftKey||(e.preventDefault(),this.selectNextOption());break}case qe:{e.shiftKey||(e.preventDefault(),this.selectPreviousOption());break}case Qe:{e.preventDefault(),this.selectLastOption();break}case Je:return this.focusAndScrollOptionIntoView(),!0;case We:case Ge:return!0;case ve:if(this.typeaheadExpired)return!0;default:return t.length===1&&this.handleTypeAhead(`${t}`),!0}}mousedownHandler(e){return this.shouldSkipFocus=!this.contains(document.activeElement),!0}multipleChanged(e,t){this.ariaMultiSelectable=t?"true":null}selectedIndexChanged(e,t){var o;if(!this.hasSelectableOptions){this.selectedIndex=-1;return}if(!((o=this.options[this.selectedIndex])===null||o===void 0)&&o.disabled&&typeof e=="number"){let i=this.getSelectableIndex(e,t),r=i>-1?i:e;this.selectedIndex=r,t===r&&this.selectedIndexChanged(t,r);return}this.setSelectedOptions()}selectedOptionsChanged(e,t){var o;let i=t.filter(n.slottedOptionFilter);(o=this.options)===null||o===void 0||o.forEach(r=>{let s=w.getNotifier(r);s.unsubscribe(this,"selected"),r.selected=i.includes(r),s.subscribe(this,"selected")})}selectFirstOption(){var e,t;this.disabled||(this.selectedIndex=(t=(e=this.options)===null||e===void 0?void 0:e.findIndex(o=>!o.disabled))!==null&&t!==void 0?t:-1)}selectLastOption(){this.disabled||(this.selectedIndex=si(this.options,e=>!e.disabled))}selectNextOption(){!this.disabled&&this.selectedIndex<this.options.length-1&&(this.selectedIndex+=1)}selectPreviousOption(){!this.disabled&&this.selectedIndex>0&&(this.selectedIndex=this.selectedIndex-1)}setDefaultSelectedOption(){var e,t;this.selectedIndex=(t=(e=this.options)===null||e===void 0?void 0:e.findIndex(o=>o.defaultSelected))!==null&&t!==void 0?t:-1}setSelectedOptions(){var e,t,o;!((e=this.options)===null||e===void 0)&&e.length&&(this.selectedOptions=[this.options[this.selectedIndex]],this.ariaActiveDescendant=(o=(t=this.firstSelectedOption)===null||t===void 0?void 0:t.id)!==null&&o!==void 0?o:"",this.focusAndScrollOptionIntoView())}slottedOptionsChanged(e,t){this.options=t.reduce((i,r)=>(Bn(r)&&i.push(r),i),[]);let o=`${this.options.length}`;this.options.forEach((i,r)=>{i.id||(i.id=Ut("option-")),i.ariaPosInSet=`${r+1}`,i.ariaSetSize=o}),this.$fastController.isConnected&&(this.setSelectedOptions(),this.setDefaultSelectedOption())}typeaheadBufferChanged(e,t){if(this.$fastController.isConnected){let o=this.getTypeaheadMatches();if(o.length){let i=this.options.indexOf(o[0]);i>-1&&(this.selectedIndex=i)}this.typeaheadExpired=!1}}};R.slottedOptionFilter=n=>Bn(n)&&!n.hidden;R.TYPE_AHEAD_TIMEOUT_MS=1e3;f([b({mode:"boolean"})],R.prototype,"disabled",void 0);f([k],R.prototype,"selectedIndex",void 0);f([k],R.prototype,"selectedOptions",void 0);f([k],R.prototype,"slottedOptions",void 0);f([k],R.prototype,"typeaheadBuffer",void 0);var ee=class{};f([k],ee.prototype,"ariaActiveDescendant",void 0);f([k],ee.prototype,"ariaDisabled",void 0);f([k],ee.prototype,"ariaExpanded",void 0);f([k],ee.prototype,"ariaMultiSelectable",void 0);W(ee,O);W(R,ee);var ct={above:"above",below:"below"};function dt(n){let e=n.parentElement;if(e)return e;{let t=n.getRootNode();if(t.host instanceof HTMLElement)return t.host}return null}function vi(n,e){let t=e;for(;t!==null;){if(t===n)return!0;t=dt(t)}return!1}var te=document.createElement("div");function Or(n){return n instanceof me}var ht=class{setProperty(e,t){_.queueUpdate(()=>this.target.setProperty(e,t))}removeProperty(e){_.queueUpdate(()=>this.target.removeProperty(e))}},Ln=class extends ht{constructor(e){super();let t=new CSSStyleSheet;t[Ft]=!0,this.target=t.cssRules[t.insertRule(":host{}")].style,e.$fastController.addStyles(E.create([t]))}},Nn=class extends ht{constructor(){super();let e=new CSSStyleSheet;this.target=e.cssRules[e.insertRule(":root{}")].style,document.adoptedStyleSheets=[...document.adoptedStyleSheets,e]}},Vn=class extends ht{constructor(){super(),this.style=document.createElement("style"),document.head.appendChild(this.style);let{sheet:e}=this.style;if(e){let t=e.insertRule(":root{}",e.cssRules.length);this.target=e.cssRules[t].style}}},Wt=class{constructor(e){this.store=new Map,this.target=null;let t=e.$fastController;this.style=document.createElement("style"),t.addStyles(this.style),w.getNotifier(t).subscribe(this,"isConnected"),this.handleChange(t,"isConnected")}targetChanged(){if(this.target!==null)for(let[e,t]of this.store.entries())this.target.setProperty(e,t)}setProperty(e,t){this.store.set(e,t),_.queueUpdate(()=>{this.target!==null&&this.target.setProperty(e,t)})}removeProperty(e){this.store.delete(e),_.queueUpdate(()=>{this.target!==null&&this.target.removeProperty(e)})}handleChange(e,t){let{sheet:o}=this.style;if(o){let i=o.insertRule(":host{}",o.cssRules.length);this.target=o.cssRules[i].style}else this.target=null}};f([k],Wt.prototype,"target",void 0);var Hn=class{constructor(e){this.target=e.style}setProperty(e,t){_.queueUpdate(()=>this.target.setProperty(e,t))}removeProperty(e){_.queueUpdate(()=>this.target.removeProperty(e))}},xe=class n{setProperty(e,t){n.properties[e]=t;for(let o of n.roots.values())Fe.getOrCreate(n.normalizeRoot(o)).setProperty(e,t)}removeProperty(e){delete n.properties[e];for(let t of n.roots.values())Fe.getOrCreate(n.normalizeRoot(t)).removeProperty(e)}static registerRoot(e){let{roots:t}=n;if(!t.has(e)){t.add(e);let o=Fe.getOrCreate(this.normalizeRoot(e));for(let i in n.properties)o.setProperty(i,n.properties[i])}}static unregisterRoot(e){let{roots:t}=n;if(t.has(e)){t.delete(e);let o=Fe.getOrCreate(n.normalizeRoot(e));for(let i in n.properties)o.removeProperty(i)}}static normalizeRoot(e){return e===te?document:e}};xe.roots=new Set;xe.properties={};var Mn=new WeakMap,Tr=_.supportsAdoptedStyleSheets?Ln:Wt,Fe=Object.freeze({getOrCreate(n){if(Mn.has(n))return Mn.get(n);let e;return n===te?e=new xe:n instanceof Document?e=_.supportsAdoptedStyleSheets?new Nn:new Vn:Or(n)?e=new Tr(n):e=new Hn(n),Mn.set(n,e),e}});var J=class n extends Te{constructor(e){super(),this.subscribers=new WeakMap,this._appliedTo=new Set,this.name=e.name,e.cssCustomPropertyName!==null&&(this.cssCustomProperty=`--${e.cssCustomPropertyName}`,this.cssVar=`var(${this.cssCustomProperty})`),this.id=n.uniqueId(),n.tokensById.set(this.id,this)}get appliedTo(){return[...this._appliedTo]}static from(e){return new n({name:typeof e=="string"?e:e.name,cssCustomPropertyName:typeof e=="string"?e:e.cssCustomPropertyName===void 0?e.name:e.cssCustomPropertyName})}static isCSSDesignToken(e){return typeof e.cssCustomProperty=="string"}static isDerivedDesignTokenValue(e){return typeof e=="function"}static getTokenById(e){return n.tokensById.get(e)}getOrCreateSubscriberSet(e=this){return this.subscribers.get(e)||this.subscribers.set(e,new Set)&&this.subscribers.get(e)}createCSS(){return this.cssVar||""}getValueFor(e){let t=N.getOrCreate(e).get(this);if(t!==void 0)return t;throw new Error(`Value could not be retrieved for token named "${this.name}". Ensure the value is set for ${e} or an ancestor of ${e}.`)}setValueFor(e,t){return this._appliedTo.add(e),t instanceof n&&(t=this.alias(t)),N.getOrCreate(e).set(this,t),this}deleteValueFor(e){return this._appliedTo.delete(e),N.existsFor(e)&&N.getOrCreate(e).delete(this),this}withDefault(e){return this.setValueFor(te,e),this}subscribe(e,t){let o=this.getOrCreateSubscriberSet(t);t&&!N.existsFor(t)&&N.getOrCreate(t),o.has(e)||o.add(e)}unsubscribe(e,t){let o=this.subscribers.get(t||this);o&&o.has(e)&&o.delete(e)}notify(e){let t=Object.freeze({token:this,target:e});this.subscribers.has(this)&&this.subscribers.get(this).forEach(o=>o.handleChange(t)),this.subscribers.has(e)&&this.subscribers.get(e).forEach(o=>o.handleChange(t))}alias(e){return(t=>e.getValueFor(t))}};J.uniqueId=(()=>{let n=0;return()=>(n++,n.toString(16))})();J.tokensById=new Map;var zn=class{startReflection(e,t){e.subscribe(this,t),this.handleChange({token:e,target:t})}stopReflection(e,t){e.unsubscribe(this,t),this.remove(e,t)}handleChange(e){let{token:t,target:o}=e;this.add(t,o)}add(e,t){Fe.getOrCreate(t).setProperty(e.cssCustomProperty,this.resolveCSSValue(N.getOrCreate(t).get(e)))}remove(e,t){Fe.getOrCreate(t).removeProperty(e.cssCustomProperty)}resolveCSSValue(e){return e&&typeof e.createCSS=="function"?e.createCSS():e}},jn=class{constructor(e,t,o){this.source=e,this.token=t,this.node=o,this.dependencies=new Set,this.observer=w.binding(e,this,!1),this.observer.handleChange=this.observer.call,this.handleChange()}disconnect(){this.observer.disconnect()}handleChange(){try{this.node.store.set(this.token,this.observer.observe(this.node.target,fe))}catch(e){console.error(e)}}},Un=class{constructor(){this.values=new Map}set(e,t){this.values.get(e)!==t&&(this.values.set(e,t),w.getNotifier(this).notify(e.id))}get(e){return w.track(this,e.id),this.values.get(e)}delete(e){this.values.delete(e),w.getNotifier(this).notify(e.id)}all(){return this.values.entries()}},ut=new WeakMap,pt=new WeakMap,N=class n{constructor(e){this.target=e,this.store=new Un,this.children=[],this.assignedValues=new Map,this.reflecting=new Set,this.bindingObservers=new Map,this.tokenValueChangeHandler={handleChange:(t,o)=>{let i=J.getTokenById(o);i&&(i.notify(this.target),this.updateCSSTokenReflection(t,i))}},ut.set(e,this),w.getNotifier(this.store).subscribe(this.tokenValueChangeHandler),e instanceof me?e.$fastController.addBehaviors([this]):e.isConnected&&this.bind()}static getOrCreate(e){return ut.get(e)||new n(e)}static existsFor(e){return ut.has(e)}static findParent(e){if(te!==e.target){let t=dt(e.target);for(;t!==null;){if(ut.has(t))return ut.get(t);t=dt(t)}return n.getOrCreate(te)}return null}static findClosestAssignedNode(e,t){let o=t;do{if(o.has(e))return o;o=o.parent?o.parent:o.target!==te?n.getOrCreate(te):null}while(o!==null);return null}get parent(){return pt.get(this)||null}updateCSSTokenReflection(e,t){if(J.isCSSDesignToken(t)){let o=this.parent,i=this.isReflecting(t);if(o){let r=o.get(t),s=e.get(t);r!==s&&!i?this.reflectToCSS(t):r===s&&i&&this.stopReflectToCSS(t)}else i||this.reflectToCSS(t)}}has(e){return this.assignedValues.has(e)}get(e){let t=this.store.get(e);if(t!==void 0)return t;let o=this.getRaw(e);if(o!==void 0)return this.hydrate(e,o),this.get(e)}getRaw(e){var t;return this.assignedValues.has(e)?this.assignedValues.get(e):(t=n.findClosestAssignedNode(e,this))===null||t===void 0?void 0:t.getRaw(e)}set(e,t){J.isDerivedDesignTokenValue(this.assignedValues.get(e))&&this.tearDownBindingObserver(e),this.assignedValues.set(e,t),J.isDerivedDesignTokenValue(t)?this.setupBindingObserver(e,t):this.store.set(e,t)}delete(e){this.assignedValues.delete(e),this.tearDownBindingObserver(e);let t=this.getRaw(e);t?this.hydrate(e,t):this.store.delete(e)}bind(){let e=n.findParent(this);e&&e.appendChild(this);for(let t of this.assignedValues.keys())t.notify(this.target)}unbind(){this.parent&&pt.get(this).removeChild(this);for(let e of this.bindingObservers.keys())this.tearDownBindingObserver(e)}appendChild(e){e.parent&&pt.get(e).removeChild(e);let t=this.children.filter(o=>e.contains(o));pt.set(e,this),this.children.push(e),t.forEach(o=>e.appendChild(o)),w.getNotifier(this.store).subscribe(e);for(let[o,i]of this.store.all())e.hydrate(o,this.bindingObservers.has(o)?this.getRaw(o):i),e.updateCSSTokenReflection(e.store,o)}removeChild(e){let t=this.children.indexOf(e);if(t!==-1&&this.children.splice(t,1),w.getNotifier(this.store).unsubscribe(e),e.parent!==this)return!1;let o=pt.delete(e);for(let[i]of this.store.all())e.hydrate(i,e.getRaw(i)),e.updateCSSTokenReflection(e.store,i);return o}contains(e){return vi(this.target,e.target)}reflectToCSS(e){this.isReflecting(e)||(this.reflecting.add(e),n.cssCustomPropertyReflector.startReflection(e,this.target))}stopReflectToCSS(e){this.isReflecting(e)&&(this.reflecting.delete(e),n.cssCustomPropertyReflector.stopReflection(e,this.target))}isReflecting(e){return this.reflecting.has(e)}handleChange(e,t){let o=J.getTokenById(t);o&&(this.hydrate(o,this.getRaw(o)),this.updateCSSTokenReflection(this.store,o))}hydrate(e,t){if(!this.has(e)){let o=this.bindingObservers.get(e);J.isDerivedDesignTokenValue(t)?o?o.source!==t&&(this.tearDownBindingObserver(e),this.setupBindingObserver(e,t)):this.setupBindingObserver(e,t):(o&&this.tearDownBindingObserver(e),this.store.set(e,t))}}setupBindingObserver(e,t){let o=new jn(t,e,this);return this.bindingObservers.set(e,o),o}tearDownBindingObserver(e){return this.bindingObservers.has(e)?(this.bindingObservers.get(e).disconnect(),this.bindingObservers.delete(e),!0):!1}};N.cssCustomPropertyReflector=new zn;f([k],N.prototype,"children",void 0);function Ar(n){return J.from(n)}var ft=Object.freeze({create:Ar,notifyConnection(n){return!n.isConnected||!N.existsFor(n)?!1:(N.getOrCreate(n).bind(),!0)},notifyDisconnection(n){return n.isConnected||!N.existsFor(n)?!1:(N.getOrCreate(n).unbind(),!0)},registerRoot(n=te){xe.registerRoot(n)},unregisterRoot(n=te){xe.unregisterRoot(n)}});var qn=Object.freeze({definitionCallbackOnly:null,ignoreDuplicate:Symbol()}),Wn=new Map,Gt=new Map,Ye=null,mt=S.createInterface(n=>n.cachedCallback(e=>(Ye===null&&(Ye=new Xt(null,e)),Ye))),Xn=Object.freeze({tagFor(n){return Gt.get(n)},responsibleFor(n){let e=n.$$designSystem$$;return e||S.findResponsibleContainer(n).get(mt)},getOrCreate(n){if(!n)return Ye===null&&(Ye=S.getOrCreateDOMContainer().get(mt)),Ye;let e=n.$$designSystem$$;if(e)return e;let t=S.getOrCreateDOMContainer(n);if(t.has(mt,!1))return t.get(mt);{let o=new Xt(n,t);return t.register(Ae.instance(mt,o)),o}}});function Ir(n,e,t){return typeof n=="string"?{name:n,type:e,callback:t}:n}var Xt=class{constructor(e,t){this.owner=e,this.container=t,this.designTokensInitialized=!1,this.prefix="fast",this.shadowRootMode=void 0,this.disambiguate=()=>qn.definitionCallbackOnly,e!==null&&(e.$$designSystem$$=this)}withPrefix(e){return this.prefix=e,this}withShadowRootMode(e){return this.shadowRootMode=e,this}withElementDisambiguation(e){return this.disambiguate=e,this}withDesignTokenRoot(e){return this.designTokenRoot=e,this}register(...e){let t=this.container,o=[],i=this.disambiguate,r=this.shadowRootMode,s={elementPrefix:this.prefix,tryDefineElement(a,d,l){let h=Ir(a,d,l),{name:p,callback:c,baseClass:u}=h,{type:g}=h,y=p,C=Wn.get(y),x=!0;for(;C;){let v=i(y,g,C);switch(v){case qn.ignoreDuplicate:return;case qn.definitionCallbackOnly:x=!1,C=void 0;break;default:y=v,C=Wn.get(y);break}}x&&((Gt.has(g)||g===D)&&(g=class extends g{}),Wn.set(y,g),Gt.set(g,y),u&&Gt.set(u,y)),o.push(new Gn(t,y,g,r,c,x))}};this.designTokensInitialized||(this.designTokensInitialized=!0,this.designTokenRoot!==null&&ft.registerRoot(this.designTokenRoot)),t.registerWithContext(s,...e);for(let a of o)a.callback(a),a.willDefine&&a.definition!==null&&a.definition.define();return this}},Gn=class{constructor(e,t,o,i,r,s){this.container=e,this.name=t,this.type=o,this.shadowRootMode=i,this.callback=r,this.willDefine=s,this.definition=null}definePresentation(e){jt.define(this.name,e,this.container)}defineElement(e){this.definition=new K(this.type,Object.assign(Object.assign({},e),{name:this.name}))}tagFor(e){return Xn.tagFor(e)}};var yi=(n,e)=>F`
    <template
        aria-checked="${t=>t.ariaChecked}"
        aria-disabled="${t=>t.ariaDisabled}"
        aria-posinset="${t=>t.ariaPosInSet}"
        aria-selected="${t=>t.ariaSelected}"
        aria-setsize="${t=>t.ariaSetSize}"
        class="${t=>[t.checked&&"checked",t.selected&&"selected",t.disabled&&"disabled"].filter(Boolean).join(" ")}"
        role="option"
    >
        ${je(n,e)}
        <span class="content" part="content">
            <slot ${ge("content")}></slot>
        </span>
        ${ze(n,e)}
    </template>
`;var De=class extends R{constructor(){super(...arguments),this.activeIndex=-1,this.rangeStartIndex=-1}get activeOption(){return this.options[this.activeIndex]}get checkedOptions(){var e;return(e=this.options)===null||e===void 0?void 0:e.filter(t=>t.checked)}get firstSelectedOptionIndex(){return this.options.indexOf(this.firstSelectedOption)}activeIndexChanged(e,t){var o,i;this.ariaActiveDescendant=(i=(o=this.options[t])===null||o===void 0?void 0:o.id)!==null&&i!==void 0?i:"",this.focusAndScrollOptionIntoView()}checkActiveIndex(){if(!this.multiple)return;let e=this.activeOption;e&&(e.checked=!0)}checkFirstOption(e=!1){e?(this.rangeStartIndex===-1&&(this.rangeStartIndex=this.activeIndex+1),this.options.forEach((t,o)=>{t.checked=at(o,this.rangeStartIndex)})):this.uncheckAllOptions(),this.activeIndex=0,this.checkActiveIndex()}checkLastOption(e=!1){e?(this.rangeStartIndex===-1&&(this.rangeStartIndex=this.activeIndex),this.options.forEach((t,o)=>{t.checked=at(o,this.rangeStartIndex,this.options.length)})):this.uncheckAllOptions(),this.activeIndex=this.options.length-1,this.checkActiveIndex()}connectedCallback(){super.connectedCallback(),this.addEventListener("focusout",this.focusoutHandler)}disconnectedCallback(){this.removeEventListener("focusout",this.focusoutHandler),super.disconnectedCallback()}checkNextOption(e=!1){e?(this.rangeStartIndex===-1&&(this.rangeStartIndex=this.activeIndex),this.options.forEach((t,o)=>{t.checked=at(o,this.rangeStartIndex,this.activeIndex+1)})):this.uncheckAllOptions(),this.activeIndex+=this.activeIndex<this.options.length-1?1:0,this.checkActiveIndex()}checkPreviousOption(e=!1){e?(this.rangeStartIndex===-1&&(this.rangeStartIndex=this.activeIndex),this.checkedOptions.length===1&&(this.rangeStartIndex+=1),this.options.forEach((t,o)=>{t.checked=at(o,this.activeIndex,this.rangeStartIndex)})):this.uncheckAllOptions(),this.activeIndex-=this.activeIndex>0?1:0,this.checkActiveIndex()}clickHandler(e){var t;if(!this.multiple)return super.clickHandler(e);let o=(t=e.target)===null||t===void 0?void 0:t.closest("[role=option]");if(!(!o||o.disabled))return this.uncheckAllOptions(),this.activeIndex=this.options.indexOf(o),this.checkActiveIndex(),this.toggleSelectedForAllCheckedOptions(),!0}focusAndScrollOptionIntoView(){super.focusAndScrollOptionIntoView(this.activeOption)}focusinHandler(e){if(!this.multiple)return super.focusinHandler(e);!this.shouldSkipFocus&&e.target===e.currentTarget&&(this.uncheckAllOptions(),this.activeIndex===-1&&(this.activeIndex=this.firstSelectedOptionIndex!==-1?this.firstSelectedOptionIndex:0),this.checkActiveIndex(),this.setSelectedOptions(),this.focusAndScrollOptionIntoView()),this.shouldSkipFocus=!1}focusoutHandler(e){this.multiple&&this.uncheckAllOptions()}keydownHandler(e){if(!this.multiple)return super.keydownHandler(e);if(this.disabled)return!0;let{key:t,shiftKey:o}=e;switch(this.shouldSkipFocus=!1,t){case Xe:{this.checkFirstOption(o);return}case Ue:{this.checkNextOption(o);return}case qe:{this.checkPreviousOption(o);return}case Qe:{this.checkLastOption(o);return}case Je:return this.focusAndScrollOptionIntoView(),!0;case Ge:return this.uncheckAllOptions(),this.checkActiveIndex(),!0;case ve:if(e.preventDefault(),this.typeAheadExpired){this.toggleSelectedForAllCheckedOptions();return}default:return t.length===1&&this.handleTypeAhead(`${t}`),!0}}mousedownHandler(e){if(e.offsetX>=0&&e.offsetX<=this.scrollWidth)return super.mousedownHandler(e)}multipleChanged(e,t){var o;this.ariaMultiSelectable=t?"true":null,(o=this.options)===null||o===void 0||o.forEach(i=>{i.checked=t?!1:void 0}),this.setSelectedOptions()}setSelectedOptions(){if(!this.multiple){super.setSelectedOptions();return}this.$fastController.isConnected&&this.options&&(this.selectedOptions=this.options.filter(e=>e.selected),this.focusAndScrollOptionIntoView())}sizeChanged(e,t){var o;let i=Math.max(0,parseInt((o=t?.toFixed())!==null&&o!==void 0?o:"",10));i!==t&&_.queueUpdate(()=>{this.size=i})}toggleSelectedForAllCheckedOptions(){let e=this.checkedOptions.filter(o=>!o.disabled),t=!e.every(o=>o.selected);e.forEach(o=>o.selected=t),this.selectedIndex=this.options.indexOf(e[e.length-1]),this.setSelectedOptions()}typeaheadBufferChanged(e,t){if(!this.multiple){super.typeaheadBufferChanged(e,t);return}if(this.$fastController.isConnected){let o=this.getTypeaheadMatches(),i=this.options.indexOf(o[0]);i>-1&&(this.activeIndex=i,this.uncheckAllOptions(),this.checkActiveIndex()),this.typeAheadExpired=!1}}uncheckAllOptions(e=!1){this.options.forEach(t=>t.checked=this.multiple?!1:void 0),e||(this.rangeStartIndex=-1)}};f([k],De.prototype,"activeIndex",void 0);f([b({mode:"boolean"})],De.prototype,"multiple",void 0);f([b({converter:He})],De.prototype,"size",void 0);var Qn=class extends D{},Qt=class extends lt(Qn){constructor(){super(...arguments),this.proxy=document.createElement("input")}};var Jn={email:"email",password:"password",tel:"tel",text:"text",url:"url"};var B=class extends Qt{constructor(){super(...arguments),this.type=Jn.text}readOnlyChanged(){this.proxy instanceof HTMLInputElement&&(this.proxy.readOnly=this.readOnly,this.validate())}autofocusChanged(){this.proxy instanceof HTMLInputElement&&(this.proxy.autofocus=this.autofocus,this.validate())}placeholderChanged(){this.proxy instanceof HTMLInputElement&&(this.proxy.placeholder=this.placeholder)}typeChanged(){this.proxy instanceof HTMLInputElement&&(this.proxy.type=this.type,this.validate())}listChanged(){this.proxy instanceof HTMLInputElement&&(this.proxy.setAttribute("list",this.list),this.validate())}maxlengthChanged(){this.proxy instanceof HTMLInputElement&&(this.proxy.maxLength=this.maxlength,this.validate())}minlengthChanged(){this.proxy instanceof HTMLInputElement&&(this.proxy.minLength=this.minlength,this.validate())}patternChanged(){this.proxy instanceof HTMLInputElement&&(this.proxy.pattern=this.pattern,this.validate())}sizeChanged(){this.proxy instanceof HTMLInputElement&&(this.proxy.size=this.size)}spellcheckChanged(){this.proxy instanceof HTMLInputElement&&(this.proxy.spellcheck=this.spellcheck)}connectedCallback(){super.connectedCallback(),this.proxy.setAttribute("type",this.type),this.validate(),this.autofocus&&_.queueUpdate(()=>{this.focus()})}select(){this.control.select(),this.$emit("select")}handleTextInput(){this.value=this.control.value}handleChange(){this.$emit("change")}validate(){super.validate(this.control)}};f([b({attribute:"readonly",mode:"boolean"})],B.prototype,"readOnly",void 0);f([b({mode:"boolean"})],B.prototype,"autofocus",void 0);f([b],B.prototype,"placeholder",void 0);f([b],B.prototype,"type",void 0);f([b],B.prototype,"list",void 0);f([b({converter:He})],B.prototype,"maxlength",void 0);f([b({converter:He})],B.prototype,"minlength",void 0);f([b],B.prototype,"pattern",void 0);f([b({converter:He})],B.prototype,"size",void 0);f([b({mode:"boolean"})],B.prototype,"spellcheck",void 0);f([k],B.prototype,"defaultSlottedNodes",void 0);var Jt=class{};W(Jt,O);W(B,be,Jt);function xi(n,e,t){return n.nodeType!==Node.TEXT_NODE?!0:typeof n.nodeValue=="string"&&!!n.nodeValue.trim().length}var Yn=class extends De{},Yt=class extends lt(Yn){constructor(){super(...arguments),this.proxy=document.createElement("select")}};var Y=class extends Yt{constructor(){super(...arguments),this.open=!1,this.forcedPosition=!1,this.listboxId=Ut("listbox-"),this.maxHeight=0}openChanged(e,t){if(this.collapsible){if(this.open){this.ariaControls=this.listboxId,this.ariaExpanded="true",this.setPositioning(),this.focusAndScrollOptionIntoView(),this.indexWhenOpened=this.selectedIndex,_.queueUpdate(()=>this.focus());return}this.ariaControls="",this.ariaExpanded="false"}}get collapsible(){return!(this.multiple||typeof this.size=="number")}get value(){return w.track(this,"value"),this._value}set value(e){var t,o,i,r,s,a,d;let l=`${this._value}`;if(!((t=this._options)===null||t===void 0)&&t.length){let h=this._options.findIndex(u=>u.value===e),p=(i=(o=this._options[this.selectedIndex])===null||o===void 0?void 0:o.value)!==null&&i!==void 0?i:null,c=(s=(r=this._options[h])===null||r===void 0?void 0:r.value)!==null&&s!==void 0?s:null;(h===-1||p!==c)&&(e="",this.selectedIndex=h),e=(d=(a=this.firstSelectedOption)===null||a===void 0?void 0:a.value)!==null&&d!==void 0?d:e}l!==e&&(this._value=e,super.valueChanged(l,e),w.notify(this,"value"),this.updateDisplayValue())}updateValue(e){var t,o;this.$fastController.isConnected&&(this.value=(o=(t=this.firstSelectedOption)===null||t===void 0?void 0:t.value)!==null&&o!==void 0?o:""),e&&(this.$emit("input"),this.$emit("change",this,{bubbles:!0,composed:void 0}))}selectedIndexChanged(e,t){super.selectedIndexChanged(e,t),this.updateValue()}positionChanged(e,t){this.positionAttribute=t,this.setPositioning()}setPositioning(){let e=this.getBoundingClientRect(),o=window.innerHeight-e.bottom;this.position=this.forcedPosition?this.positionAttribute:e.top>o?ct.above:ct.below,this.positionAttribute=this.forcedPosition?this.positionAttribute:this.position,this.maxHeight=this.position===ct.above?~~e.top:~~o}get displayValue(){var e,t;return w.track(this,"displayValue"),(t=(e=this.firstSelectedOption)===null||e===void 0?void 0:e.text)!==null&&t!==void 0?t:""}disabledChanged(e,t){super.disabledChanged&&super.disabledChanged(e,t),this.ariaDisabled=this.disabled?"true":"false"}formResetCallback(){this.setProxyOptions(),super.setDefaultSelectedOption(),this.selectedIndex===-1&&(this.selectedIndex=0)}clickHandler(e){if(!this.disabled){if(this.open){let t=e.target.closest("option,[role=option]");if(t&&t.disabled)return}return super.clickHandler(e),this.open=this.collapsible&&!this.open,!this.open&&this.indexWhenOpened!==this.selectedIndex&&this.updateValue(!0),!0}}focusoutHandler(e){var t;if(super.focusoutHandler(e),!this.open)return!0;let o=e.relatedTarget;if(this.isSameNode(o)){this.focus();return}!((t=this.options)===null||t===void 0)&&t.includes(o)||(this.open=!1,this.indexWhenOpened!==this.selectedIndex&&this.updateValue(!0))}handleChange(e,t){super.handleChange(e,t),t==="value"&&this.updateValue()}slottedOptionsChanged(e,t){this.options.forEach(o=>{w.getNotifier(o).unsubscribe(this,"value")}),super.slottedOptionsChanged(e,t),this.options.forEach(o=>{w.getNotifier(o).subscribe(this,"value")}),this.setProxyOptions(),this.updateValue()}mousedownHandler(e){var t;return e.offsetX>=0&&e.offsetX<=((t=this.listbox)===null||t===void 0?void 0:t.scrollWidth)?super.mousedownHandler(e):this.collapsible}multipleChanged(e,t){super.multipleChanged(e,t),this.proxy&&(this.proxy.multiple=t)}selectedOptionsChanged(e,t){var o;super.selectedOptionsChanged(e,t),(o=this.options)===null||o===void 0||o.forEach((i,r)=>{var s;let a=(s=this.proxy)===null||s===void 0?void 0:s.options.item(r);a&&(a.selected=i.selected)})}setDefaultSelectedOption(){var e;let t=(e=this.options)!==null&&e!==void 0?e:Array.from(this.children).filter(R.slottedOptionFilter),o=t?.findIndex(i=>i.hasAttribute("selected")||i.selected||i.value===this.value);if(o!==-1){this.selectedIndex=o;return}this.selectedIndex=0}setProxyOptions(){this.proxy instanceof HTMLSelectElement&&this.options&&(this.proxy.options.length=0,this.options.forEach(e=>{let t=e.proxy||(e instanceof HTMLOptionElement?e.cloneNode():null);t&&this.proxy.options.add(t)}))}keydownHandler(e){super.keydownHandler(e);let t=e.key||e.key.charCodeAt(0);switch(t){case ve:{e.preventDefault(),this.collapsible&&this.typeAheadExpired&&(this.open=!this.open);break}case Xe:case Qe:{e.preventDefault();break}case We:{e.preventDefault(),this.open=!this.open;break}case Ge:{this.collapsible&&this.open&&(e.preventDefault(),this.open=!1);break}case Je:return this.collapsible&&this.open&&(e.preventDefault(),this.open=!1),!0}return!this.open&&this.indexWhenOpened!==this.selectedIndex&&(this.updateValue(!0),this.indexWhenOpened=this.selectedIndex),!(t===Ue||t===qe)}connectedCallback(){super.connectedCallback(),this.forcedPosition=!!this.positionAttribute,this.addEventListener("contentchange",this.updateDisplayValue)}disconnectedCallback(){this.removeEventListener("contentchange",this.updateDisplayValue),super.disconnectedCallback()}sizeChanged(e,t){super.sizeChanged(e,t),this.proxy&&(this.proxy.size=t)}updateDisplayValue(){this.collapsible&&w.notify(this,"displayValue")}};f([b({attribute:"open",mode:"boolean"})],Y.prototype,"open",void 0);f([Fo],Y.prototype,"collapsible",null);f([k],Y.prototype,"control",void 0);f([b({attribute:"position"})],Y.prototype,"positionAttribute",void 0);f([k],Y.prototype,"position",void 0);f([k],Y.prototype,"maxHeight",void 0);var gt=class{};f([k],gt.prototype,"ariaControls",void 0);W(gt,ee);W(Y,be,gt);var _i=(n,e)=>F`
    <template
        class="${t=>[t.collapsible&&"collapsible",t.collapsible&&t.open&&"open",t.disabled&&"disabled",t.collapsible&&t.position].filter(Boolean).join(" ")}"
        aria-activedescendant="${t=>t.ariaActiveDescendant}"
        aria-controls="${t=>t.ariaControls}"
        aria-disabled="${t=>t.ariaDisabled}"
        aria-expanded="${t=>t.ariaExpanded}"
        aria-haspopup="${t=>t.collapsible?"listbox":null}"
        aria-multiselectable="${t=>t.ariaMultiSelectable}"
        ?open="${t=>t.open}"
        role="combobox"
        tabindex="${t=>t.disabled?null:"0"}"
        @click="${(t,o)=>t.clickHandler(o.event)}"
        @focusin="${(t,o)=>t.focusinHandler(o.event)}"
        @focusout="${(t,o)=>t.focusoutHandler(o.event)}"
        @keydown="${(t,o)=>t.keydownHandler(o.event)}"
        @mousedown="${(t,o)=>t.mousedownHandler(o.event)}"
    >
        ${Wo(t=>t.collapsible,F`
                <div
                    class="control"
                    part="control"
                    ?disabled="${t=>t.disabled}"
                    ${z("control")}
                >
                    ${je(n,e)}
                    <slot name="button-container">
                        <div class="selected-value" part="selected-value">
                            <slot name="selected-value">${t=>t.displayValue}</slot>
                        </div>
                        <div aria-hidden="true" class="indicator" part="indicator">
                            <slot name="indicator">
                                ${e.indicator||""}
                            </slot>
                        </div>
                    </slot>
                    ${ze(n,e)}
                </div>
            `)}
        <div
            class="listbox"
            id="${t=>t.listboxId}"
            part="listbox"
            role="listbox"
            ?disabled="${t=>t.disabled}"
            ?hidden="${t=>t.collapsible?!t.open:!1}"
            ${z("listbox")}
        >
            <slot
                ${ge({filter:R.slottedOptionFilter,flatten:!0,property:"slottedOptions"})}
            ></slot>
        </div>
    </template>
`;var wi=(n,e)=>F`
    <template
        class="
            ${t=>t.readOnly?"readonly":""}
        "
    >
        <label
            part="label"
            for="control"
            class="${t=>t.defaultSlottedNodes&&t.defaultSlottedNodes.length?"label":"label label__hidden"}"
        >
            <slot
                ${ge({property:"defaultSlottedNodes",filter:xi})}
            ></slot>
        </label>
        <div class="root" part="root">
            ${je(n,e)}
            <input
                class="control"
                part="control"
                id="control"
                @input="${t=>t.handleTextInput()}"
                @change="${t=>t.handleChange()}"
                ?autofocus="${t=>t.autofocus}"
                ?disabled="${t=>t.disabled}"
                list="${t=>t.list}"
                maxlength="${t=>t.maxlength}"
                minlength="${t=>t.minlength}"
                pattern="${t=>t.pattern}"
                placeholder="${t=>t.placeholder}"
                ?readonly="${t=>t.readOnly}"
                ?required="${t=>t.required}"
                size="${t=>t.size}"
                ?spellcheck="${t=>t.spellcheck}"
                :value="${t=>t.value}"
                type="${t=>t.type}"
                aria-atomic="${t=>t.ariaAtomic}"
                aria-busy="${t=>t.ariaBusy}"
                aria-controls="${t=>t.ariaControls}"
                aria-current="${t=>t.ariaCurrent}"
                aria-describedby="${t=>t.ariaDescribedby}"
                aria-details="${t=>t.ariaDetails}"
                aria-disabled="${t=>t.ariaDisabled}"
                aria-errormessage="${t=>t.ariaErrormessage}"
                aria-flowto="${t=>t.ariaFlowto}"
                aria-haspopup="${t=>t.ariaHaspopup}"
                aria-hidden="${t=>t.ariaHidden}"
                aria-invalid="${t=>t.ariaInvalid}"
                aria-keyshortcuts="${t=>t.ariaKeyshortcuts}"
                aria-label="${t=>t.ariaLabel}"
                aria-labelledby="${t=>t.ariaLabelledby}"
                aria-live="${t=>t.ariaLive}"
                aria-owns="${t=>t.ariaOwns}"
                aria-relevant="${t=>t.ariaRelevant}"
                aria-roledescription="${t=>t.ariaRoledescription}"
                ${z("control")}
            />
            ${ze(n,e)}
        </div>
    </template>
`;var re="not-allowed";var Er=":host([hidden]){display:none}";function ne(n){return`${Er}:host{display:${n}}`}var se=ci()?"focus-visible":"focus";function ki(n){return Xn.getOrCreate(n).withPrefix("vscode")}function Ci(n){window.addEventListener("load",()=>{new MutationObserver(()=>{$i(n)}).observe(document.body,{attributes:!0,attributeFilter:["class"]}),$i(n)})}function $i(n){let e=getComputedStyle(document.body),t=document.querySelector("body");if(t){let o=t.getAttribute("data-vscode-theme-kind");for(let[i,r]of n){let s=e.getPropertyValue(i).toString();if(o==="vscode-high-contrast")s.length===0&&r.name.includes("background")&&(s="transparent"),r.name==="button-icon-hover-background"&&(s="transparent");else if(o==="vscode-high-contrast-light"){if(s.length===0&&r.name.includes("background"))switch(r.name){case"button-primary-hover-background":s="#0F4A85";break;case"button-secondary-hover-background":s="transparent";break;case"button-icon-hover-background":s="transparent";break}}else r.name==="contrast-active-border"&&(s="transparent");r.setValueFor(t,s)}}}var Si=new Map,Oi=!1;function m(n,e){let t=ft.create(n);if(e){if(e.includes("--fake-vscode-token")){let o="id"+Math.random().toString(16).slice(2);e=`${e}-${o}`}Si.set(e,t)}return Oi||(Ci(Si),Oi=!0),t}var Qd=m("background","--vscode-editor-background").withDefault("#1e1e1e"),V=m("border-width").withDefault(1),Jd=m("contrast-active-border","--vscode-contrastActiveBorder").withDefault("#f38518"),Yd=m("contrast-border","--vscode-contrastBorder").withDefault("#6fc3df"),Ti=m("corner-radius").withDefault(0),Ze=m("corner-radius-round").withDefault(2),I=m("design-unit").withDefault(4),_e=m("disabled-opacity").withDefault(.4),U=m("focus-border","--vscode-focusBorder").withDefault("#007fd4"),we=m("font-family","--vscode-font-family").withDefault("-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif, Apple Color Emoji, Segoe UI Emoji, Segoe UI Symbol"),Zd=m("font-weight","--vscode-font-weight").withDefault("400"),q=m("foreground","--vscode-foreground").withDefault("#cccccc"),Ke=m("input-height").withDefault("26"),Zt=m("input-min-width").withDefault("100px"),ae=m("type-ramp-base-font-size","--vscode-font-size").withDefault("13px"),le=m("type-ramp-base-line-height").withDefault("normal"),Ai=m("type-ramp-minus1-font-size").withDefault("11px"),Ii=m("type-ramp-minus1-line-height").withDefault("16px"),Kd=m("type-ramp-minus2-font-size").withDefault("9px"),eh=m("type-ramp-minus2-line-height").withDefault("16px"),th=m("type-ramp-plus1-font-size").withDefault("16px"),nh=m("type-ramp-plus1-line-height").withDefault("24px"),oh=m("scrollbarWidth").withDefault("10px"),ih=m("scrollbarHeight").withDefault("10px"),rh=m("scrollbar-slider-background","--vscode-scrollbarSlider-background").withDefault("#79797966"),sh=m("scrollbar-slider-hover-background","--vscode-scrollbarSlider-hoverBackground").withDefault("#646464b3"),ah=m("scrollbar-slider-active-background","--vscode-scrollbarSlider-activeBackground").withDefault("#bfbfbf66"),Ei=m("badge-background","--vscode-badge-background").withDefault("#4d4d4d"),Pi=m("badge-foreground","--vscode-badge-foreground").withDefault("#ffffff"),Fi=m("button-border","--vscode-button-border").withDefault("transparent"),lh=m("button-icon-background").withDefault("transparent"),ch=m("button-icon-corner-radius").withDefault("5px"),dh=m("button-icon-outline-offset").withDefault(0),hh=m("button-icon-hover-background","--fake-vscode-token").withDefault("rgba(90, 93, 94, 0.31)"),uh=m("button-icon-padding").withDefault("3px"),ph=m("button-primary-background","--vscode-button-background").withDefault("#0e639c"),fh=m("button-primary-foreground","--vscode-button-foreground").withDefault("#ffffff"),mh=m("button-primary-hover-background","--vscode-button-hoverBackground").withDefault("#1177bb"),gh=m("button-secondary-background","--vscode-button-secondaryBackground").withDefault("#3a3d41"),bh=m("button-secondary-foreground","--vscode-button-secondaryForeground").withDefault("#ffffff"),vh=m("button-secondary-hover-background","--vscode-button-secondaryHoverBackground").withDefault("#45494e"),yh=m("button-padding-horizontal").withDefault("11px"),xh=m("button-padding-vertical").withDefault("4px"),Kt=m("checkbox-background","--vscode-checkbox-background").withDefault("#3c3c3c"),Zn=m("checkbox-border","--vscode-checkbox-border").withDefault("#3c3c3c"),Di=m("checkbox-corner-radius").withDefault(3),_h=m("checkbox-foreground","--vscode-checkbox-foreground").withDefault("#f0f0f0"),ke=m("list-active-selection-background","--vscode-list-activeSelectionBackground").withDefault("#094771"),et=m("list-active-selection-foreground","--vscode-list-activeSelectionForeground").withDefault("#ffffff"),wh=m("list-hover-background","--vscode-list-hoverBackground").withDefault("#2a2d2e"),kh=m("divider-background","--vscode-settings-dropdownListBorder").withDefault("#454545"),bt=m("dropdown-background","--vscode-dropdown-background").withDefault("#3c3c3c"),Re=m("dropdown-border","--vscode-dropdown-border").withDefault("#3c3c3c"),$h=m("dropdown-foreground","--vscode-dropdown-foreground").withDefault("#f0f0f0"),Ri=m("dropdown-list-max-height").withDefault("200px"),en=m("input-background","--vscode-input-background").withDefault("#3c3c3c"),Bi=m("input-foreground","--vscode-input-foreground").withDefault("#cccccc"),Ch=m("input-placeholder-foreground","--vscode-input-placeholderForeground").withDefault("#cccccc"),Sh=m("link-active-foreground","--vscode-textLink-activeForeground").withDefault("#3794ff"),Oh=m("link-foreground","--vscode-textLink-foreground").withDefault("#3794ff"),Th=m("progress-background","--vscode-progressBar-background").withDefault("#0e70c0"),Ah=m("panel-tab-active-border","--vscode-panelTitle-activeBorder").withDefault("#e7e7e7"),Ih=m("panel-tab-active-foreground","--vscode-panelTitle-activeForeground").withDefault("#e7e7e7"),Eh=m("panel-tab-foreground","--vscode-panelTitle-inactiveForeground").withDefault("#e7e7e799"),Ph=m("panel-view-background","--vscode-panel-background").withDefault("#1e1e1e"),Fh=m("panel-view-border","--vscode-panel-border").withDefault("#80808059"),Dh=m("tag-corner-radius").withDefault("2px");var Mi=(n,e)=>Q`
	${ne("inline-block")} :host {
		box-sizing: border-box;
		font-family: ${we};
		font-size: ${Ai};
		line-height: ${Ii};
		text-align: center;
	}
	.control {
		align-items: center;
		background-color: ${Ei};
		border: calc(${V} * 1px) solid ${Fi};
		border-radius: 11px;
		box-sizing: border-box;
		color: ${Pi};
		display: flex;
		height: calc(${I} * 4px);
		justify-content: center;
		min-width: calc(${I} * 4px + 2px);
		min-height: calc(${I} * 4px + 2px);
		padding: 3px 6px;
	}
`;var Kn=class extends Ee{connectedCallback(){super.connectedCallback(),this.circular||(this.circular=!0)}},eo=Kn.compose({baseName:"badge",template:hi,styles:Mi});var Li=(n,e)=>Q`
	${ne("inline-flex")} :host {
		align-items: center;
		outline: none;
		margin: calc(${I} * 1px) 0;
		user-select: none;
		font-size: ${ae};
		line-height: ${le};
	}
	.control {
		position: relative;
		width: calc(${I} * 4px + 2px);
		height: calc(${I} * 4px + 2px);
		box-sizing: border-box;
		border-radius: calc(${Di} * 1px);
		border: calc(${V} * 1px) solid ${Zn};
		background: ${Kt};
		outline: none;
		cursor: pointer;
	}
	.label {
		font-family: ${we};
		color: ${q};
		padding-inline-start: calc(${I} * 2px + 2px);
		margin-inline-end: calc(${I} * 2px + 2px);
		cursor: pointer;
	}
	.label__hidden {
		display: none;
		visibility: hidden;
	}
	.checked-indicator {
		width: 100%;
		height: 100%;
		display: block;
		fill: ${q};
		opacity: 0;
		pointer-events: none;
	}
	.indeterminate-indicator {
		border-radius: 2px;
		background: ${q};
		position: absolute;
		top: 50%;
		left: 50%;
		width: 50%;
		height: 50%;
		transform: translate(-50%, -50%);
		opacity: 0;
	}
	:host(:enabled) .control:hover {
		background: ${Kt};
		border-color: ${Zn};
	}
	:host(:enabled) .control:active {
		background: ${Kt};
		border-color: ${U};
	}
	:host(:${se}) .control {
		border: calc(${V} * 1px) solid ${U};
	}
	:host(.disabled) .label,
	:host(.readonly) .label,
	:host(.readonly) .control,
	:host(.disabled) .control {
		cursor: ${re};
	}
	:host(.checked:not(.indeterminate)) .checked-indicator,
	:host(.indeterminate) .indeterminate-indicator {
		opacity: 1;
	}
	:host(.disabled) {
		opacity: ${_e};
	}
`;var to=class extends Pe{connectedCallback(){super.connectedCallback(),this.textContent?this.setAttribute("aria-label",this.textContent):this.setAttribute("aria-label","Checkbox")}},no=to.compose({baseName:"checkbox",template:bi,styles:Li,checkedIndicator:`
		<svg 
			part="checked-indicator"
			class="checked-indicator"
			width="16" 
			height="16" 
			viewBox="0 0 16 16" 
			xmlns="http://www.w3.org/2000/svg" 
			fill="currentColor"
		>
			<path 
				fill-rule="evenodd" 
				clip-rule="evenodd" 
				d="M14.431 3.323l-8.47 10-.79-.036-3.35-4.77.818-.574 2.978 4.24 8.051-9.506.764.646z"
			/>
		</svg>
	`,indeterminateIndicator:`
		<div part="indeterminate-indicator" class="indeterminate-indicator"></div>
	`});var Ni=(n,e)=>Q`
	${ne("inline-flex")} :host {
		background: ${bt};
		border-radius: calc(${Ze} * 1px);
		box-sizing: border-box;
		color: ${q};
		contain: contents;
		font-family: ${we};
		height: calc(${Ke} * 1px);
		position: relative;
		user-select: none;
		min-width: ${Zt};
		outline: none;
		vertical-align: top;
	}
	.control {
		align-items: center;
		box-sizing: border-box;
		border: calc(${V} * 1px) solid ${Re};
		border-radius: calc(${Ze} * 1px);
		cursor: pointer;
		display: flex;
		font-family: inherit;
		font-size: ${ae};
		line-height: ${le};
		min-height: 100%;
		padding: 2px 6px 2px 8px;
		width: 100%;
	}
	.listbox {
		background: ${bt};
		border: calc(${V} * 1px) solid ${U};
		border-radius: calc(${Ze} * 1px);
		box-sizing: border-box;
		display: inline-flex;
		flex-direction: column;
		left: 0;
		max-height: ${Ri};
		padding: 0;
		overflow-y: auto;
		position: absolute;
		width: 100%;
		z-index: 1;
	}
	.listbox[hidden] {
		display: none;
	}
	:host(:${se}) .control {
		border-color: ${U};
	}
	:host(:not([disabled]):hover) {
		background: ${bt};
		border-color: ${Re};
	}
	:host(:${se}) ::slotted([aria-selected="true"][role="option"]:not([disabled])) {
		background: ${ke};
		border: calc(${V} * 1px) solid transparent;
		color: ${et};
	}
	:host([disabled]) {
		cursor: ${re};
		opacity: ${_e};
	}
	:host([disabled]) .control {
		cursor: ${re};
		user-select: none;
	}
	:host([disabled]:hover) {
		background: ${bt};
		color: ${q};
		fill: currentcolor;
	}
	:host(:not([disabled])) .control:active {
		border-color: ${U};
	}
	:host(:empty) .listbox {
		display: none;
	}
	:host([open]) .control {
		border-color: ${U};
	}
	:host([open][position='above']) .listbox {
		border-bottom-left-radius: 0;
		border-bottom-right-radius: 0;
	}
	:host([open][position='below']) .listbox {
		border-top-left-radius: 0;
		border-top-right-radius: 0;
	}
	:host([open][position='above']) .listbox {
		bottom: calc(${Ke} * 1px);
	}
	:host([open][position='below']) .listbox {
		top: calc(${Ke} * 1px);
	}
	.selected-value {
		flex: 1 1 auto;
		font-family: inherit;
		overflow: hidden;
		text-align: start;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.indicator {
		flex: 0 0 auto;
		margin-inline-start: 1em;
	}
	slot[name='listbox'] {
		display: none;
		width: 100%;
	}
	:host([open]) slot[name='listbox'] {
		display: flex;
		position: absolute;
	}
	.end {
		margin-inline-start: auto;
	}
	.start,
	.end,
	.indicator,
	.select-indicator,
	::slotted(svg),
	::slotted(span) {
		fill: currentcolor;
		height: 1em;
		min-height: calc(${I} * 4px);
		min-width: calc(${I} * 4px);
		width: 1em;
	}
	::slotted([role='option']),
	::slotted(option) {
		flex: 0 0 auto;
	}
`;var oo=class extends Y{},io=oo.compose({baseName:"dropdown",template:_i,styles:Ni,indicator:`
		<svg 
			class="select-indicator"
			part="select-indicator"
			width="16" 
			height="16" 
			viewBox="0 0 16 16" 
			xmlns="http://www.w3.org/2000/svg" 
			fill="currentColor"
		>
			<path 
				fill-rule="evenodd" 
				clip-rule="evenodd" 
				d="M7.976 10.072l4.357-4.357.62.618L8.284 11h-.618L3 6.333l.619-.618 4.357 4.357z"
			/>
		</svg>
	`});var Vi=(n,e)=>Q`
	${ne("inline-flex")} :host {
		font-family: var(--body-font);
		border-radius: ${Ti};
		border: calc(${V} * 1px) solid transparent;
		box-sizing: border-box;
		color: ${q};
		cursor: pointer;
		fill: currentcolor;
		font-size: ${ae};
		line-height: ${le};
		margin: 0;
		outline: none;
		overflow: hidden;
		padding: 0 calc((${I} / 2) * 1px)
			calc((${I} / 4) * 1px);
		user-select: none;
		white-space: nowrap;
	}
	:host(:${se}) {
		border-color: ${U};
		background: ${ke};
		color: ${q};
	}
	:host([aria-selected='true']) {
		background: ${ke};
		border: calc(${V} * 1px) solid transparent;
		color: ${et};
	}
	:host(:active) {
		background: ${ke};
		color: ${et};
	}
	:host(:not([aria-selected='true']):hover) {
		background: ${ke};
		border: calc(${V} * 1px) solid transparent;
		color: ${et};
	}
	:host(:not([aria-selected='true']):active) {
		background: ${ke};
		color: ${q};
	}
	:host([disabled]) {
		cursor: ${re};
		opacity: ${_e};
	}
	:host([disabled]:hover) {
		background-color: inherit;
	}
	.content {
		grid-column-start: 2;
		justify-self: start;
		overflow: hidden;
		text-overflow: ellipsis;
	}
`;var ro=class extends G{connectedCallback(){super.connectedCallback(),this.textContent?this.setAttribute("aria-label",this.textContent):this.setAttribute("aria-label","Option")}},so=ro.compose({baseName:"option",template:yi,styles:Vi});var Hi=(n,e)=>Q`
	${ne("inline-block")} :host {
		font-family: ${we};
		outline: none;
		user-select: none;
	}
	.root {
		box-sizing: border-box;
		position: relative;
		display: flex;
		flex-direction: row;
		color: ${Bi};
		background: ${en};
		border-radius: calc(${Ze} * 1px);
		border: calc(${V} * 1px) solid ${Re};
		height: calc(${Ke} * 1px);
		min-width: ${Zt};
	}
	.control {
		-webkit-appearance: none;
		font: inherit;
		background: transparent;
		border: 0;
		color: inherit;
		height: calc(100% - (${I} * 1px));
		width: 100%;
		margin-top: auto;
		margin-bottom: auto;
		border: none;
		padding: 0 calc(${I} * 2px + 1px);
		font-size: ${ae};
		line-height: ${le};
	}
	.control:hover,
	.control:${se},
	.control:disabled,
	.control:active {
		outline: none;
	}
	.label {
		display: block;
		color: ${q};
		cursor: pointer;
		font-size: ${ae};
		line-height: ${le};
		margin-bottom: 2px;
	}
	.label__hidden {
		display: none;
		visibility: hidden;
	}
	.start,
	.end {
		display: flex;
		margin: auto;
		fill: currentcolor;
	}
	::slotted(svg),
	::slotted(span) {
		width: calc(${I} * 4px);
		height: calc(${I} * 4px);
	}
	.start {
		margin-inline-start: calc(${I} * 2px);
	}
	.end {
		margin-inline-end: calc(${I} * 2px);
	}
	:host(:hover:not([disabled])) .root {
		background: ${en};
		border-color: ${Re};
	}
	:host(:active:not([disabled])) .root {
		background: ${en};
		border-color: ${U};
	}
	:host(:focus-within:not([disabled])) .root {
		border-color: ${U};
	}
	:host([disabled]) .label,
	:host([readonly]) .label,
	:host([readonly]) .control,
	:host([disabled]) .control {
		cursor: ${re};
	}
	:host([disabled]) {
		opacity: ${_e};
	}
	:host([disabled]) .control {
		border-color: ${Re};
	}
`;var ao=class extends B{connectedCallback(){super.connectedCallback(),this.textContent?this.setAttribute("aria-label",this.textContent):this.setAttribute("aria-label","Text field")}},lo=ao.compose({baseName:"text-field",template:wi,styles:Hi,shadowOptions:{delegatesFocus:!0}});ki().register(lo(),io(),so(),no(),eo());function Pr(n){return n.header_v||n.label_v||n.header_e||n.label_e||n.name}function Fr({f:n,role:e,fieldName:t,hidden:o,tab_index:i}){if(o)return null;if(e==="label"){let d=Pr(n);return/<[a-z]/i.test(d)?$`<label class="field-label" dangerouslySetInnerHTML=${{__html:d}}></label>`:$`<label class="field-label">${d}</label>`}if(e==="description")return $`<span class="description-html" dangerouslySetInnerHTML=${{__html:n.footer_v||""}}></span>`;if(e==="lookup_name")return $`<span class="readonly-value" title="${t}">${t}</span>`;if(e==="control"&&n.read_only)return $`<span class="readonly-value" title="${n.name}">${n.name}</span>`;let r=n.disabled||n.inactive?!0:void 0,s=i!==void 0?i:-1,a=n.inactive?"opacity: 0.6;":"";if(n.kind==="grid")return $`<div class="grid-placeholder"><vscode-badge>${n.grid_placeholder}</vscode-badge></div>`;if(n.kind==="checkbox")return $`<vscode-checkbox disabled=${r} tabindex=${s} style="${a}" title="${n.name}"></vscode-checkbox>`;if(n.kind==="dropdown"){let d=(n.options||[]).map(l=>$`<vscode-option value="${l.value}">${l.label_v}</vscode-option>`);return $`<vscode-dropdown disabled=${r} tabindex=${s} style="${a}">
      <vscode-option value="">${n.name}</vscode-option>
      ${d}
    </vscode-dropdown>`}return n.kind==="date"?$`<vscode-text-field placeholder="dd/mm/yyyy" disabled=${r} tabindex=${s} style="${a}" value="${n.name}"></vscode-text-field>`:$`<vscode-text-field disabled=${r} tabindex=${s} style="${a}" value="${n.name}"></vscode-text-field>`}var tn=-2;function Dr({row:n,fields:e,split:t,anchor:o,field_tab_indexes:i={}}){let r=n.column_widths,s=new Set;(n.cells||[]).forEach(p=>{p&&p.type==="slot"&&p.slot&&p.slot.role==="label"&&s.add(p.start_col)});let a=(p,c=0)=>p.map((u,g)=>{if(u===0)return"0px";let y=c+g,C=s.has(y)?tn:0,x=u+C;return o&&y+1===o?`minmax(${x}px, 1fr)`:`minmax(${x}px, ${x}px)`}).join(" "),d=(p,c)=>{if(p.type==="empty")return p.start_col>=c?null:p;if(p.type!=="slot")return p;if(p.start_col>=c)return null;let u=c-p.start_col,g=Math.min(p.col_span||1,u);return{...p,col_span:g}},l=(p,c)=>p.map(u=>{if(!u)return null;let g=()=>{window.__fbo_preview_vscode&&window.__fbo_preview_vscode.postMessage({type:"revealViewItem",raw_item_value:n.raw_item_value,field:u.type==="slot"?u.slot.field:null,start_col:u.start_col,role:u.type==="slot"?u.slot.role:"empty"})};if(u.type==="empty"){let y=Number(c[u.start_col])||0;return $`<div class="form-cell-empty" style="grid-column: ${u.start_col+1} / span 1; width: ${y}px; min-width: ${y}px; max-width: ${y}px;"
        onClick=${g}></div>`}if(u.type==="slot"){let y=e[u.slot.field]||{name:u.slot.field,kind:"input",read_only:!1,hidden:!1},C=c[u.start_col]!==void 0?c[u.start_col]:1,x=y.hidden||C===0,v=u.slot.role==="label",T=v?"overflow: visible;":"overflow: hidden;",P=`grid-column: ${u.start_col+1} / span ${u.col_span}; ${T}`;if(x)return $`<div class="form-cell" style="${P} visibility: hidden; pointer-events: none;"></div>`;let X=v?-1:i[u.slot.field];return $`<div class="form-cell ${v?"form-cell--label":""}" style="${P}"
        onClick=${g}>
        <${Fr} f=${y} role=${u.slot.role} fieldName=${u.slot.field} hidden=${x} tab_index=${X} />
      </div>`}return null});if(t!=null&&t>0&&t<=r.length){let p=r.slice(0,t),c=r.slice(t),u=[],g=[];n.cells.forEach(j=>{if(j.start_col<t){let M=d(j,p.length);M&&u.push(M)}else{let M={...j,start_col:j.start_col-t},Z=d(M,c.length);Z&&g.push(Z)}});let y=a(p,0),C=a(c,t),x=p.reduce((j,M,Z)=>{if(M<=0)return j;let H=s.has(Z)?tn:0;return j+M+H},0),v=c.reduce((j,M,Z)=>{if(M<=0)return j;let H=t+Z,ce=s.has(H)?tn:0;return j+M+ce},0),T=o!=null&&o>0&&o<=t,P=o!=null&&o>t,X=T?`display: grid; grid-template-columns: ${y}; flex: 1 1 auto; min-width: ${x}px; width: 100%; align-items: center; justify-items: stretch;`:`display: grid; grid-template-columns: ${y}; flex: 0 0 auto; min-width: ${x}px; align-items: center; justify-items: stretch;`,$e=P?`display: grid; grid-template-columns: ${C}; flex: 1 1 auto; min-width: ${v}px; width: 100%; align-items: center; justify-items: stretch;`:`display: grid; grid-template-columns: ${C}; flex: 0 0 auto; margin-left: auto; min-width: ${v}px; align-items: center; justify-items: stretch;`;return $`<div class="form-row-split" style="display: flex; width: 100%; align-items: start; margin-bottom: 6px;">
       <div class="panel-left" style="${X}">
          ${l(u,p)}
       </div>
       <div class="panel-right" style="${$e}">
          ${l(g,c)}
       </div>
    </div>`}let h=a(r,0);return $`<div class="form-row" style="display: grid; grid-template-columns: ${h}; margin-bottom: 6px; align-items: center; width: 100%; justify-items: stretch;">
    ${l(n.cells,r)}
  </div>`}var vt=class extends he{constructor(){super(),this.state={hover_guide:null}}render(){let{rows:e,fields:t,split:o,anchor:i,show_anchor:r,show_split:s,base_tab_index:a=1}=this.props,{hover_guide:d}=this.state;if(!e||e.length===0)return null;let l={},h=a,p=(u,g)=>!(g!=="control"||u.read_only||u.disabled||u.inactive||u.hidden||u.kind==="grid");e.forEach(u=>{(u.cells||[]).forEach(g=>{if(g&&g.type==="slot"&&(!o||g.start_col<o)){let y=t[g.slot.field]||{};p(y,g.slot.role)&&(l[g.slot.field]=h++)}})}),o!=null&&o>0&&e.forEach(u=>{(u.cells||[]).forEach(g=>{if(g&&g.type==="slot"&&g.start_col>=o){let y=t[g.slot.field]||{};p(y,g.slot.role)&&(l[g.slot.field]=h++)}})});let c=null;if(r||s){let u=e[0]?.column_widths||[],g=new Set;e.forEach(x=>{(x.cells||[]).forEach(v=>{v&&v.type==="slot"&&v.slot&&v.slot.role==="label"&&g.add(v.start_col)})});let y=u.map((x,v)=>{if(x===0)return 0;let T=g.has(v)?tn:0;return x+T}),C=[];if(s&&o!=null&&o>0&&o<=u.length){let x=y.slice(o).reduce((T,P)=>T+P,0),v=d==="split"?$`<div class="guide-tooltip tooltip-flip">Đây là đường chia cắt Form ra 2 phần. Khi bấm Tab sẽ Focus vào các Field Phần 1 sau đó mới tới các Field phần 2</div>`:null;C.push($`<div class="guide-line guide-split" style="right: ${x}px;" title="split=${o}"
                              onMouseEnter=${()=>this.setState({hover_guide:"split"})}
                              onMouseLeave=${()=>this.setState({hover_guide:null})}><span>S:${o}</span>${v}</div>`)}if(r&&i!=null&&i>0&&i<=u.length)if(o!=null&&o>0&&o<=u.length)if(i<=o){let x=d==="anchor"?$`<div class="guide-tooltip">Giãn Field và Label khi co giãn Form với 2 trường hợp sau:<br/>1. Đường này cắt qua Field<br/>2. Đường này cắt hoặc nằm liền kề trước Label</div>`:null,v=y.slice(0,i-1).reduce((T,P)=>T+P,0);C.push($`<div class="guide-line guide-anchor" style="left: ${v}px;" title="anchor=${i}"
                                  onMouseEnter=${()=>this.setState({hover_guide:"anchor"})}
                                  onMouseLeave=${()=>this.setState({hover_guide:null})}><span>A:${i}</span>${x}</div>`)}else{let x=d==="anchor"?$`<div class="guide-tooltip tooltip-flip">Giãn Field và Label khi co giãn Form với 2 trường hợp sau:<br/>1. Đường này cắt qua Field<br/>2. Đường này cắt hoặc nằm liền kề trước Label</div>`:null,v=y.slice(i-1).reduce((T,P)=>T+P,0);C.push($`<div class="guide-line guide-anchor" style="right: ${v}px;" title="anchor=${i}"
                                  onMouseEnter=${()=>this.setState({hover_guide:"anchor"})}
                                  onMouseLeave=${()=>this.setState({hover_guide:null})}><span>A:${i}</span>${x}</div>`)}else{let x=d==="anchor"?$`<div class="guide-tooltip">Giãn Field và Label khi co giãn Form với 2 trường hợp sau:<br/>1. Đường này cắt qua Field<br/>2. Đường này cắt hoặc nằm liền kề trước Label</div>`:null,v=y.slice(0,i-1).reduce((T,P)=>T+P,0);C.push($`<div class="guide-line guide-anchor" style="left: ${v}px;" title="anchor=${i}"
                                onMouseEnter=${()=>this.setState({hover_guide:"anchor"})}
                                onMouseLeave=${()=>this.setState({hover_guide:null})}><span>A:${i}</span>${x}</div>`)}C.length>0&&(c=$`<div class="layout-guide-layer">${C}</div>`)}return $`<div class="category-panel" style="position: relative;">
      ${c}
      ${e.map(u=>$`<${Dr} row=${u} fields=${t} split=${o} anchor=${i} field_tab_indexes=${l} />`)}
    </div>`}},co=class extends he{constructor(){super(),this.state={model:null,error:null,activeTabId:null,show_anchor:!1,show_split:!1},window.addEventListener("message",e=>{let t=e.data;t.command==="updateModel"?this.setState({model:t.model,error:null}):t.command==="error"&&this.setState({error:t.message})})}componentDidMount(){try{typeof acquireVsCodeApi=="function"&&(window.__fbo_preview_vscode||(window.__fbo_preview_vscode=acquireVsCodeApi()),window.__fbo_preview_vscode.postMessage({type:"ready"}))}catch{}}setActiveTab(e){this.setState({activeTabId:e})}render(){let{model:e,error:t,activeTabId:o,show_anchor:i,show_split:r}=this.state;if(t)return $`<div class="error-banner">⚠ ${t}</div>`;if(!e)return $`<div class="loading">Loading Preview Form…</div>`;let s=e.view;if(!s)return $`<div class="error-banner">No View config found!</div>`;let a=[...s.categories].sort((l,h)=>l.declaration_order-h.declaration_order),d=o||(a.length>0?a[0].index:null);return $`
      <div class="fbo-form-preview">
        <!-- FEAT-01: Toolbar -->
        <div class="fbo-toolbar">
          <button class="fbo-toolbar-btn ${i?"active":""}" 
                  title="Hiện cột co giãn (anchor)"
                  onClick=${()=>this.setState({show_anchor:!i})}>
            ⚓ Anchor
          </button>
          <button class="fbo-toolbar-btn ${r?"active":""}" 
                  title="Hiện ranh giới panel trái/phải (split)"
                  onClick=${()=>this.setState({show_split:!r})}>
            ✂ Split
          </button>
        </div>

        <!-- General Section -->
        ${s.rows_general.length>0&&$`
          <div class="general-section">
            <${vt} rows=${s.rows_general} fields=${e.fields} split=${s.split} anchor=${s.anchor} show_anchor=${i} show_split=${r} base_tab_index=${1e3} />
          </div>
        `}

        <!-- Tabs Section -->
        ${a.length>0&&$`
          <div class="fbo-tab-container">
            <div class="fbo-tab-list">
              ${a.map(l=>$`
                <div class="fbo-tab-item ${d===l.index?"active":""}" 
                     onClick=${()=>this.setActiveTab(l.index)}>
                  ${l.header_v||l.index}
                </div>
              `)}
            </div>
            <div class="fbo-tab-panels">
              ${a.map((l,h)=>$`
                <div class="fbo-tab-panel" style="display: ${d===l.index?"block":"none"};">
                  <${vt} rows=${s.rows_by_category[l.index]||[]} fields=${e.fields} split=${l.split} anchor=${l.anchor} show_anchor=${i} show_split=${r} base_tab_index=${2e3+h*1e3} />
                </div>
              `)}
            </div>
          </div>
        `}

        <!-- Footer Section (sticky) -->
        ${s.rows_by_category[-1]&&s.rows_by_category[-1].length>0&&$`
          <div class="footer-section">
            <${vt} rows=${s.rows_by_category[-1]} fields=${e.fields} split=${s.footer_category?s.footer_category.split:null} anchor=${s.footer_category?s.footer_category.anchor:null} show_anchor=${i} show_split=${r} base_tab_index=${9e4} />
          </div>
        `}
      </div>
    `}};dn($`<${co} />`,document.getElementById("app"));})();
/*! Bundled license information:

tslib/tslib.es6.js:
  (*! *****************************************************************************
  Copyright (c) Microsoft Corporation.
  
  Permission to use, copy, modify, and/or distribute this software for any
  purpose with or without fee is hereby granted.
  
  THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
  REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
  AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
  INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
  LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
  OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
  PERFORMANCE OF THIS SOFTWARE.
  ***************************************************************************** *)
*/
//# sourceMappingURL=bundle.js.map
