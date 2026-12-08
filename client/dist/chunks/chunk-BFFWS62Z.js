import{a as ki}from"./chunk-67BNJGZI.js";import{a as Bi,d as Fi}from"./chunk-7PLA2B5L.js";import{a as Hi,e as Ni,f as Di}from"./chunk-UFVNWMH7.js";import{a as Oi}from"./chunk-QROWQRZZ.js";import*as gt from"three";import{GLTFLoader as Fs}from"three/addons/loaders/GLTFLoader.js";import{MeshoptDecoder as ks}from"three/addons/libs/meshopt_decoder.module.js";import{mergeGeometries as zs}from"three/addons/utils/BufferGeometryUtils.js";import*as En from"three";import*as ht from"three";import*as si from"three";import*as Pn from"three";import*as $e from"three";import*as at from"three";import*as Pr from"three";import*as Ze from"three";import*as ae from"three";import*as or from"three";import*as dt from"three";import*as xe from"three";import*as li from"three";import*as ve from"three";import*as ei from"three";import*as Sn from"three";import*as Sr from"three";import*as zn from"three";import*as Wn from"three";import*as re from"three";import*as Gn from"three";import*as Qn from"three";import*as Ue from"three";import*as rt from"three";import*as di from"three";import*as ar from"three";import*as nt from"three";import*as pt from"three";import*as sr from"three";import*as Gt from"three";import*as pi from"three";import*as ot from"three";import*as ct from"three";import*as At from"three";import*as mt from"three";import*as bt from"three";import*as Ar from"three";import*as be from"three";import*as qn from"three";import*as $n from"three";import*as Be from"three";import*as to from"three";import*as Yt from"three";import*as ro from"three";import*as io from"three";import*as br from"three";import*as ft from"three";import{BufferAttribute as fi}from"three";var fr=(e,t,r)=>new Promise((i,n)=>{var o=a=>{try{l(r.next(a))}catch(u){n(u)}},s=a=>{try{l(r.throw(a))}catch(u){n(u)}},l=a=>a.done?i(a.value):Promise.resolve(a.value).then(o,s);l((r=r.apply(e,t)).next())}),te=(e,t,r)=>new Promise((i,n)=>{var o=a=>{try{l(r.next(a))}catch(u){n(u)}},s=a=>{try{l(r.throw(a))}catch(u){n(u)}},l=a=>a.done?i(a.value):Promise.resolve(a.value).then(o,s);l((r=r.apply(e,t)).next())}),zi=class extends En.Object3D{constructor(e){super(),this.weight=0,this.isBinary=!1,this.overrideBlink="none",this.overrideLookAt="none",this.overrideMouth="none",this._binds=[],this.name=`VRMExpression_${e}`,this.expressionName=e,this.type="VRMExpression",this.visible=!1}get binds(){return this._binds}get overrideBlinkAmount(){return this.overrideBlink==="block"?0<this.outputWeight?1:0:this.overrideBlink==="blend"?this.outputWeight:0}get overrideLookAtAmount(){return this.overrideLookAt==="block"?0<this.outputWeight?1:0:this.overrideLookAt==="blend"?this.outputWeight:0}get overrideMouthAmount(){return this.overrideMouth==="block"?0<this.outputWeight?1:0:this.overrideMouth==="blend"?this.outputWeight:0}get outputWeight(){return this.isBinary?this.weight>.5?1:0:this.weight}addBind(e){this._binds.push(e)}deleteBind(e){let t=this._binds.indexOf(e);t>=0&&this._binds.splice(t,1)}applyWeight(e){var t;let r=this.outputWeight;r*=(t=e?.multiplier)!=null?t:1,this.isBinary&&r<1&&(r=0),this._binds.forEach(i=>i.applyWeight(r))}clearAppliedWeight(){this._binds.forEach(e=>e.clearAppliedWeight())}};function An(e,t,r){var i,n;let o=e.parser.json,s=(i=o.nodes)==null?void 0:i[t];if(s==null)return console.warn(`extractPrimitivesInternal: Attempt to use nodes[${t}] of glTF but the node doesn't exist`),null;let l=s.mesh;if(l==null)return null;let a=(n=o.meshes)==null?void 0:n[l];if(a==null)return console.warn(`extractPrimitivesInternal: Attempt to use meshes[${l}] of glTF but the mesh doesn't exist`),null;let u=a.primitives.length,m=[];return r.traverse(c=>{m.length<u&&c.isMesh&&m.push(c)}),m}function Wi(e,t){return te(this,null,function*(){let r=yield e.parser.getDependency("node",t);return An(e,t,r)})}function Gi(e){return te(this,null,function*(){let t=yield e.parser.getDependencies("node"),r=new Map;return t.forEach((i,n)=>{let o=An(e,n,i);o!=null&&r.set(n,o)}),r})}var ti={Aa:"aa",Ih:"ih",Ou:"ou",Ee:"ee",Oh:"oh",Blink:"blink",Happy:"happy",Angry:"angry",Sad:"sad",Relaxed:"relaxed",LookUp:"lookUp",Surprised:"surprised",LookDown:"lookDown",LookLeft:"lookLeft",LookRight:"lookRight",BlinkLeft:"blinkLeft",BlinkRight:"blinkRight",Neutral:"neutral"};function bn(e){return Math.max(Math.min(e,1),0)}var Yi=class Ln{constructor(){this.blinkExpressionNames=["blink","blinkLeft","blinkRight"],this.lookAtExpressionNames=["lookLeft","lookRight","lookUp","lookDown"],this.mouthExpressionNames=["aa","ee","ih","oh","ou"],this._expressions=[],this._expressionMap={}}get expressions(){return this._expressions.concat()}get expressionMap(){return Object.assign({},this._expressionMap)}get presetExpressionMap(){let t={},r=new Set(Object.values(ti));return Object.entries(this._expressionMap).forEach(([i,n])=>{r.has(i)&&(t[i]=n)}),t}get customExpressionMap(){let t={},r=new Set(Object.values(ti));return Object.entries(this._expressionMap).forEach(([i,n])=>{r.has(i)||(t[i]=n)}),t}copy(t){return this._expressions.concat().forEach(r=>{this.unregisterExpression(r)}),t._expressions.forEach(r=>{this.registerExpression(r)}),this.blinkExpressionNames=t.blinkExpressionNames.concat(),this.lookAtExpressionNames=t.lookAtExpressionNames.concat(),this.mouthExpressionNames=t.mouthExpressionNames.concat(),this}clone(){return new Ln().copy(this)}getExpression(t){var r;return(r=this._expressionMap[t])!=null?r:null}registerExpression(t){this._expressions.push(t),this._expressionMap[t.expressionName]=t}unregisterExpression(t){let r=this._expressions.indexOf(t);r===-1&&console.warn("VRMExpressionManager: The specified expressions is not registered"),this._expressions.splice(r,1),delete this._expressionMap[t.expressionName]}getValue(t){var r;let i=this.getExpression(t);return(r=i?.weight)!=null?r:null}setValue(t,r){let i=this.getExpression(t);i&&(i.weight=bn(r))}resetValues(){this._expressions.forEach(t=>{t.weight=0})}getExpressionTrackName(t){let r=this.getExpression(t);return r?`${r.name}.weight`:null}update(){let t=this._calculateWeightMultipliers();this._expressions.forEach(r=>{r.clearAppliedWeight()}),this._expressions.forEach(r=>{let i=1,n=r.expressionName;this.blinkExpressionNames.indexOf(n)!==-1&&(i*=t.blink),this.lookAtExpressionNames.indexOf(n)!==-1&&(i*=t.lookAt),this.mouthExpressionNames.indexOf(n)!==-1&&(i*=t.mouth),r.applyWeight({multiplier:i})})}_calculateWeightMultipliers(){let t=1,r=1,i=1;return this._expressions.forEach(n=>{t-=n.overrideBlinkAmount,r-=n.overrideLookAtAmount,i-=n.overrideMouthAmount}),t=Math.max(0,t),r=Math.max(0,r),i=Math.max(0,i),{blink:t,lookAt:r,mouth:i}}},Kt={Color:"color",EmissionColor:"emissionColor",ShadeColor:"shadeColor",MatcapColor:"matcapColor",RimColor:"rimColor",OutlineColor:"outlineColor"},Vo={_Color:Kt.Color,_EmissionColor:Kt.EmissionColor,_ShadeColor:Kt.ShadeColor,_RimColor:Kt.RimColor,_OutlineColor:Kt.OutlineColor},Co=new si.Color,In=class Vn{constructor({material:t,type:r,targetValue:i,targetAlpha:n}){this.material=t,this.type=r,this.targetValue=i,this.targetAlpha=n??1;let o=this._initColorBindState(),s=this._initAlphaBindState();this._state={color:o,alpha:s}}applyWeight(t){let{color:r,alpha:i}=this._state;if(r!=null){let{propertyName:n,deltaValue:o}=r,s=this.material[n];s?.add(Co.copy(o).multiplyScalar(t))}if(i!=null){let{propertyName:n,deltaValue:o}=i;this.material[n]!=null&&(this.material[n]+=o*t)}}clearAppliedWeight(){let{color:t,alpha:r}=this._state;if(t!=null){let{propertyName:i,initialValue:n}=t,o=this.material[i];o?.copy(n)}if(r!=null){let{propertyName:i,initialValue:n}=r;this.material[i]!=null&&(this.material[i]=n)}}_initColorBindState(){var t,r,i;let{material:n,type:o,targetValue:s}=this,l=this._getPropertyNameMap(),a=(r=(t=l?.[o])==null?void 0:t[0])!=null?r:null;if(a==null)return console.warn(`Tried to add a material color bind to the material ${(i=n.name)!=null?i:"(no name)"}, the type ${o} but the material or the type is not supported.`),null;let u=n[a].clone(),m=new si.Color(s.r-u.r,s.g-u.g,s.b-u.b);return{propertyName:a,initialValue:u,deltaValue:m}}_initAlphaBindState(){var t,r,i;let{material:n,type:o,targetAlpha:s}=this,l=this._getPropertyNameMap(),a=(r=(t=l?.[o])==null?void 0:t[1])!=null?r:null;if(a==null&&s!==1)return console.warn(`Tried to add a material alpha bind to the material ${(i=n.name)!=null?i:"(no name)"}, the type ${o} but the material or the type does not support alpha.`),null;if(a==null)return null;let u=n[a],m=s-u;return{propertyName:a,initialValue:u,deltaValue:m}}_getPropertyNameMap(){var t,r;return(r=(t=Object.entries(Vn._propertyNameMapMap).find(([i])=>this.material[i]===!0))==null?void 0:t[1])!=null?r:null}};In._propertyNameMapMap={isMeshStandardMaterial:{color:["color","opacity"],emissionColor:["emissive",null]},isMeshBasicMaterial:{color:["color","opacity"]},isMToonMaterial:{color:["color","opacity"],emissionColor:["emissive",null],outlineColor:["outlineColorFactor",null],matcapColor:["matcapFactor",null],rimColor:["parametricRimColorFactor",null],shadeColor:["shadeColorFactor",null]}};var ji=In,wr=class{constructor({primitives:e,index:t,weight:r}){this.primitives=e,this.index=t,this.weight=r}applyWeight(e){this.primitives.forEach(t=>{var r;((r=t.morphTargetInfluences)==null?void 0:r[this.index])!=null&&(t.morphTargetInfluences[this.index]+=this.weight*e)})}clearAppliedWeight(){this.primitives.forEach(e=>{var t;((t=e.morphTargetInfluences)==null?void 0:t[this.index])!=null&&(e.morphTargetInfluences[this.index]=0)})}},Qi=new Pn.Vector2,Cn=class Un{constructor({material:t,scale:r,offset:i}){var n,o;this.material=t,this.scale=r,this.offset=i;let s=(n=Object.entries(Un._propertyNamesMap).find(([l])=>t[l]===!0))==null?void 0:n[1];s==null?(console.warn(`Tried to add a texture transform bind to the material ${(o=t.name)!=null?o:"(no name)"} but the material is not supported.`),this._properties=[]):(this._properties=[],s.forEach(l=>{var a;let u=(a=t[l])==null?void 0:a.clone();if(!u)return null;t[l]=u;let m=u.offset.clone(),c=u.repeat.clone(),d=i.clone().sub(m),f=r.clone().sub(c);this._properties.push({name:l,initialOffset:m,deltaOffset:d,initialScale:c,deltaScale:f})}))}applyWeight(t){this._properties.forEach(r=>{let i=this.material[r.name];i!==void 0&&(i.offset.add(Qi.copy(r.deltaOffset).multiplyScalar(t)),i.repeat.add(Qi.copy(r.deltaScale).multiplyScalar(t)))})}clearAppliedWeight(){this._properties.forEach(t=>{let r=this.material[t.name];r!==void 0&&(r.offset.copy(t.initialOffset),r.repeat.copy(t.initialScale))})}};Cn._propertyNamesMap={isMeshStandardMaterial:["map","emissiveMap","bumpMap","normalMap","displacementMap","roughnessMap","metalnessMap","alphaMap"],isMeshBasicMaterial:["map","specularMap","alphaMap"],isMToonMaterial:["map","normalMap","emissiveMap","shadeMultiplyTexture","rimMultiplyTexture","outlineWidthMultiplyTexture","uvAnimationMaskTexture"]};var Xi=Cn,Uo=new Set(["1.0","1.0-beta"]),On=class Hn{get name(){return"VRMExpressionLoaderPlugin"}constructor(t){this.parser=t}afterRoot(t){return te(this,null,function*(){t.userData.vrmExpressionManager=yield this._import(t)})}_import(t){return te(this,null,function*(){let r=yield this._v1Import(t);return r||(yield this._v0Import(t))||null})}_v1Import(t){return te(this,null,function*(){var r,i;let n=this.parser.json;if(((r=n.extensionsUsed)==null?void 0:r.indexOf("VRMC_vrm"))===-1)return null;let o=(i=n.extensions)==null?void 0:i.VRMC_vrm;if(!o)return null;let s=o.specVersion;if(!Uo.has(s))return console.warn(`VRMExpressionLoaderPlugin: Unknown VRMC_vrm specVersion "${s}"`),null;let l=o.expressions;if(!l)return null;let a=new Set(Object.values(ti)),u=new Map;l.preset!=null&&Object.entries(l.preset).forEach(([c,d])=>{if(d!=null){if(!a.has(c)){console.warn(`VRMExpressionLoaderPlugin: Unknown preset name "${c}" detected. Ignoring the expression`);return}u.set(c,d)}}),l.custom!=null&&Object.entries(l.custom).forEach(([c,d])=>{if(a.has(c)){console.warn(`VRMExpressionLoaderPlugin: Custom expression cannot have preset name "${c}". Ignoring the expression`);return}u.set(c,d)});let m=new Yi;return yield Promise.all(Array.from(u.entries()).map(c=>te(this,[c],function*([d,f]){var p,v,y,S,L,D,B;let h=new zi(d);if(t.scene.add(h),h.isBinary=(p=f.isBinary)!=null?p:!1,h.overrideBlink=(v=f.overrideBlink)!=null?v:"none",h.overrideLookAt=(y=f.overrideLookAt)!=null?y:"none",h.overrideMouth=(S=f.overrideMouth)!=null?S:"none",(L=f.morphTargetBinds)==null||L.forEach(H=>te(this,null,function*(){var W;if(H.node===void 0||H.index===void 0)return;let F=yield Wi(t,H.node),k=H.index;if(!F.every(O=>Array.isArray(O.morphTargetInfluences)&&k<O.morphTargetInfluences.length)){console.warn(`VRMExpressionLoaderPlugin: ${f.name} attempts to index morph #${k} but not found.`);return}h.addBind(new wr({primitives:F,index:k,weight:(W=H.weight)!=null?W:1}))})),f.materialColorBinds||f.textureTransformBinds){let H=[];t.scene.traverse(W=>{let F=W.material;F&&(Array.isArray(F)?H.push(...F):H.push(F))}),(D=f.materialColorBinds)==null||D.forEach(W=>te(this,null,function*(){H.filter(F=>{var k;let O=(k=this.parser.associations.get(F))==null?void 0:k.materials;return W.material===O}).forEach(F=>{h.addBind(new ji({material:F,type:W.type,targetValue:new ht.Color().fromArray(W.targetValue),targetAlpha:W.targetValue[3]}))})})),(B=f.textureTransformBinds)==null||B.forEach(W=>te(this,null,function*(){H.filter(F=>{var k;let O=(k=this.parser.associations.get(F))==null?void 0:k.materials;return W.material===O}).forEach(F=>{var k,O;h.addBind(new Xi({material:F,offset:new ht.Vector2().fromArray((k=W.offset)!=null?k:[0,0]),scale:new ht.Vector2().fromArray((O=W.scale)!=null?O:[1,1])}))})}))}m.registerExpression(h)}))),m})}_v0Import(t){return te(this,null,function*(){var r;let i=this.parser.json,n=(r=i.extensions)==null?void 0:r.VRM;if(!n)return null;let o=n.blendShapeMaster;if(!o)return null;let s=new Yi,l=o.blendShapeGroups;if(!l)return s;let a=new Set;return yield Promise.all(l.map(u=>te(this,null,function*(){var m;let c=u.presetName,d=c!=null&&Hn.v0v1PresetNameMap[c]||null,f=d??u.name;if(f==null){console.warn("VRMExpressionLoaderPlugin: One of custom expressions has no name. Ignoring the expression");return}if(a.has(f)){console.warn(`VRMExpressionLoaderPlugin: An expression preset ${c} has duplicated entries. Ignoring the expression`);return}a.add(f);let p=new zi(f);t.scene.add(p),p.isBinary=(m=u.isBinary)!=null?m:!1,u.binds&&u.binds.forEach(y=>te(this,null,function*(){var S;if(y.mesh===void 0||y.index===void 0)return;let L=[];if((S=i.nodes)==null||S.forEach((B,h)=>{B.mesh===y.mesh&&L.push(h)}),L.length===0){console.warn(`VRMExpressionLoaderPlugin: ${u.name} attempts to bind a morph target to the mesh #${y.mesh} but the mesh is not found or not used in the scene. Ignoring the bind.`);return}let D=y.index;yield Promise.all(L.map(B=>te(this,null,function*(){var h;let H=yield Wi(t,B);if(!H.every(W=>Array.isArray(W.morphTargetInfluences)&&D<W.morphTargetInfluences.length)){console.warn(`VRMExpressionLoaderPlugin: ${u.name} attempts to index ${D}th morph but not found.`);return}p.addBind(new wr({primitives:H,index:D,weight:.01*((h=y.weight)!=null?h:100)}))})))}));let v=u.materialValues;v&&v.length!==0&&v.forEach(y=>{if(y.materialName===void 0||y.propertyName===void 0||y.targetValue===void 0)return;let S=[];t.scene.traverse(D=>{if(D.material){let B=D.material;Array.isArray(B)?S.push(...B.filter(h=>(h.name===y.materialName||h.name===y.materialName+" (Outline)")&&S.indexOf(h)===-1)):B.name===y.materialName&&S.indexOf(B)===-1&&S.push(B)}});let L=y.propertyName;S.forEach(D=>{if(L==="_MainTex_ST"){let h=new ht.Vector2(y.targetValue[0],y.targetValue[1]),H=new ht.Vector2(y.targetValue[2],y.targetValue[3]);H.y=1-H.y-h.y,p.addBind(new Xi({material:D,scale:h,offset:H}));return}let B=Vo[L];if(B){p.addBind(new ji({material:D,type:B,targetValue:new ht.Color().fromArray(y.targetValue),targetAlpha:y.targetValue[3]}));return}console.warn(L+" is not supported")})}),s.registerExpression(p)}))),s})}};On.v0v1PresetNameMap={a:"aa",e:"ee",i:"ih",o:"oh",u:"ou",blink:"blink",joy:"happy",angry:"angry",sorrow:"sad",fun:"relaxed",lookup:"lookUp",lookdown:"lookDown",lookleft:"lookLeft",lookright:"lookRight",blink_l:"blinkLeft",blink_r:"blinkRight",neutral:"neutral"};var Oo=On;var ui=class kt{constructor(t,r){this._firstPersonOnlyLayer=kt.DEFAULT_FIRSTPERSON_ONLY_LAYER,this._thirdPersonOnlyLayer=kt.DEFAULT_THIRDPERSON_ONLY_LAYER,this._initializedLayers=!1,this.humanoid=t,this.meshAnnotations=r}copy(t){if(this.humanoid!==t.humanoid)throw new Error("VRMFirstPerson: humanoid must be same in order to copy");return this.meshAnnotations=t.meshAnnotations.map(r=>({meshes:r.meshes.concat(),type:r.type})),this}clone(){return new kt(this.humanoid,this.meshAnnotations).copy(this)}get firstPersonOnlyLayer(){return this._firstPersonOnlyLayer}get thirdPersonOnlyLayer(){return this._thirdPersonOnlyLayer}setup({firstPersonOnlyLayer:t=kt.DEFAULT_FIRSTPERSON_ONLY_LAYER,thirdPersonOnlyLayer:r=kt.DEFAULT_THIRDPERSON_ONLY_LAYER}={}){this._initializedLayers||(this._firstPersonOnlyLayer=t,this._thirdPersonOnlyLayer=r,this.meshAnnotations.forEach(i=>{i.meshes.forEach(n=>{i.type==="firstPersonOnly"?(n.layers.set(this._firstPersonOnlyLayer),n.traverse(o=>o.layers.set(this._firstPersonOnlyLayer))):i.type==="thirdPersonOnly"?(n.layers.set(this._thirdPersonOnlyLayer),n.traverse(o=>o.layers.set(this._thirdPersonOnlyLayer))):i.type==="auto"&&this._createHeadlessModel(n)})}),this._initializedLayers=!0)}_excludeTriangles(t,r,i,n){let o=0;if(r!=null&&r.length>0)for(let s=0;s<t.length;s+=3){let l=t[s],a=t[s+1],u=t[s+2],m=r[l],c=i[l];if(m[0]>0&&n.includes(c[0])||m[1]>0&&n.includes(c[1])||m[2]>0&&n.includes(c[2])||m[3]>0&&n.includes(c[3]))continue;let d=r[a],f=i[a];if(d[0]>0&&n.includes(f[0])||d[1]>0&&n.includes(f[1])||d[2]>0&&n.includes(f[2])||d[3]>0&&n.includes(f[3]))continue;let p=r[u],v=i[u];p[0]>0&&n.includes(v[0])||p[1]>0&&n.includes(v[1])||p[2]>0&&n.includes(v[2])||p[3]>0&&n.includes(v[3])||(t[o++]=l,t[o++]=a,t[o++]=u)}return o}_createErasedMesh(t,r){let i=new $e.SkinnedMesh(t.geometry.clone(),t.material);i.name=`${t.name}(erase)`,i.frustumCulled=t.frustumCulled,i.layers.set(this._firstPersonOnlyLayer);let n=i.geometry,o=n.getAttribute("skinIndex"),s=o instanceof $e.GLBufferAttribute?[]:o.array,l=[];for(let v=0;v<s.length;v+=4)l.push([s[v],s[v+1],s[v+2],s[v+3]]);let a=n.getAttribute("skinWeight"),u=a instanceof $e.GLBufferAttribute?[]:a.array,m=[];for(let v=0;v<u.length;v+=4)m.push([u[v],u[v+1],u[v+2],u[v+3]]);let c=n.getIndex();if(!c)throw new Error("The geometry doesn't have an index buffer");let d=Array.from(c.array),f=this._excludeTriangles(d,m,l,r),p=[];for(let v=0;v<f;v++)p[v]=d[v];return n.setIndex(p),t.onBeforeRender&&(i.onBeforeRender=t.onBeforeRender),i.bind(new $e.Skeleton(t.skeleton.bones,t.skeleton.boneInverses),new $e.Matrix4),i}_createHeadlessModelForSkinnedMesh(t,r){let i=[];if(r.skeleton.bones.forEach((o,s)=>{this._isEraseTarget(o)&&i.push(s)}),!i.length){r.layers.enable(this._thirdPersonOnlyLayer),r.layers.enable(this._firstPersonOnlyLayer);return}r.layers.set(this._thirdPersonOnlyLayer);let n=this._createErasedMesh(r,i);t.add(n)}_createHeadlessModel(t){if(t.type==="Group")if(t.layers.set(this._thirdPersonOnlyLayer),this._isEraseTarget(t))t.traverse(r=>r.layers.set(this._thirdPersonOnlyLayer));else{let r=new $e.Group;r.name=`_headless_${t.name}`,r.layers.set(this._firstPersonOnlyLayer),t.parent.add(r),t.children.filter(i=>i.type==="SkinnedMesh").forEach(i=>{let n=i;this._createHeadlessModelForSkinnedMesh(r,n)})}else if(t.type==="SkinnedMesh"){let r=t;this._createHeadlessModelForSkinnedMesh(t.parent,r)}else this._isEraseTarget(t)&&(t.layers.set(this._thirdPersonOnlyLayer),t.traverse(r=>r.layers.set(this._thirdPersonOnlyLayer)))}_isEraseTarget(t){return t===this.humanoid.getRawBoneNode("head")?!0:t.parent?this._isEraseTarget(t.parent):!1}};ui.DEFAULT_FIRSTPERSON_ONLY_LAYER=9;ui.DEFAULT_THIRDPERSON_ONLY_LAYER=10;var qi=ui,Ho=new Set(["1.0","1.0-beta"]),No=class{get name(){return"VRMFirstPersonLoaderPlugin"}constructor(e){this.parser=e}afterRoot(e){return te(this,null,function*(){let t=e.userData.vrmHumanoid;if(t!==null){if(t===void 0)throw new Error("VRMFirstPersonLoaderPlugin: vrmHumanoid is undefined. VRMHumanoidLoaderPlugin have to be used first");e.userData.vrmFirstPerson=yield this._import(e,t)}})}_import(e,t){return te(this,null,function*(){if(t==null)return null;let r=yield this._v1Import(e,t);return r||(yield this._v0Import(e,t))||null})}_v1Import(e,t){return te(this,null,function*(){var r,i;let n=this.parser.json;if(((r=n.extensionsUsed)==null?void 0:r.indexOf("VRMC_vrm"))===-1)return null;let o=(i=n.extensions)==null?void 0:i.VRMC_vrm;if(!o)return null;let s=o.specVersion;if(!Ho.has(s))return console.warn(`VRMFirstPersonLoaderPlugin: Unknown VRMC_vrm specVersion "${s}"`),null;let l=o.firstPerson,a=[],u=yield Gi(e);return Array.from(u.entries()).forEach(([m,c])=>{var d,f;let p=(d=l?.meshAnnotations)==null?void 0:d.find(v=>v.node===m);a.push({meshes:c,type:(f=p?.type)!=null?f:"auto"})}),new qi(t,a)})}_v0Import(e,t){return te(this,null,function*(){var r;let i=this.parser.json,n=(r=i.extensions)==null?void 0:r.VRM;if(!n)return null;let o=n.firstPerson;if(!o)return null;let s=[],l=yield Gi(e);return Array.from(l.entries()).forEach(([a,u])=>{let m=i.nodes[a],c=o.meshAnnotations?o.meshAnnotations.find(d=>d.mesh===m.mesh):void 0;s.push({meshes:u,type:this._convertV0FlagToV1Type(c?.firstPersonFlag)})}),new qi(t,s)})}_convertV0FlagToV1Type(e){return e==="FirstPersonOnly"?"firstPersonOnly":e==="ThirdPersonOnly"?"thirdPersonOnly":e==="Both"?"both":"auto"}};var $i=new at.Vector3,Zi=new at.Vector3,Do=new at.Quaternion,Ji=class extends at.Group{constructor(e){super(),this.vrmHumanoid=e,this._boneAxesMap=new Map,Object.values(e.humanBones).forEach(t=>{let r=new at.AxesHelper(1);r.matrixAutoUpdate=!1,r.material.depthTest=!1,r.material.depthWrite=!1,this.add(r),this._boneAxesMap.set(t,r)})}dispose(){Array.from(this._boneAxesMap.values()).forEach(e=>{e.geometry.dispose(),e.material.dispose()})}updateMatrixWorld(e){Array.from(this._boneAxesMap.entries()).forEach(([t,r])=>{t.node.updateWorldMatrix(!0,!1),t.node.matrixWorld.decompose($i,Do,Zi);let i=$i.set(.1,.1,.1).divide(Zi);r.matrix.copy(t.node.matrixWorld).scale(i)}),super.updateMatrixWorld(e)}},Wr=["hips","spine","chest","upperChest","neck","head","leftEye","rightEye","jaw","leftUpperLeg","leftLowerLeg","leftFoot","leftToes","rightUpperLeg","rightLowerLeg","rightFoot","rightToes","leftShoulder","leftUpperArm","leftLowerArm","leftHand","rightShoulder","rightUpperArm","rightLowerArm","rightHand","leftThumbMetacarpal","leftThumbProximal","leftThumbDistal","leftIndexProximal","leftIndexIntermediate","leftIndexDistal","leftMiddleProximal","leftMiddleIntermediate","leftMiddleDistal","leftRingProximal","leftRingIntermediate","leftRingDistal","leftLittleProximal","leftLittleIntermediate","leftLittleDistal","rightThumbMetacarpal","rightThumbProximal","rightThumbDistal","rightIndexProximal","rightIndexIntermediate","rightIndexDistal","rightMiddleProximal","rightMiddleIntermediate","rightMiddleDistal","rightRingProximal","rightRingIntermediate","rightRingDistal","rightLittleProximal","rightLittleIntermediate","rightLittleDistal"];var Bo={hips:null,spine:"hips",chest:"spine",upperChest:"chest",neck:"upperChest",head:"neck",leftEye:"head",rightEye:"head",jaw:"head",leftUpperLeg:"hips",leftLowerLeg:"leftUpperLeg",leftFoot:"leftLowerLeg",leftToes:"leftFoot",rightUpperLeg:"hips",rightLowerLeg:"rightUpperLeg",rightFoot:"rightLowerLeg",rightToes:"rightFoot",leftShoulder:"upperChest",leftUpperArm:"leftShoulder",leftLowerArm:"leftUpperArm",leftHand:"leftLowerArm",rightShoulder:"upperChest",rightUpperArm:"rightShoulder",rightLowerArm:"rightUpperArm",rightHand:"rightLowerArm",leftThumbMetacarpal:"leftHand",leftThumbProximal:"leftThumbMetacarpal",leftThumbDistal:"leftThumbProximal",leftIndexProximal:"leftHand",leftIndexIntermediate:"leftIndexProximal",leftIndexDistal:"leftIndexIntermediate",leftMiddleProximal:"leftHand",leftMiddleIntermediate:"leftMiddleProximal",leftMiddleDistal:"leftMiddleIntermediate",leftRingProximal:"leftHand",leftRingIntermediate:"leftRingProximal",leftRingDistal:"leftRingIntermediate",leftLittleProximal:"leftHand",leftLittleIntermediate:"leftLittleProximal",leftLittleDistal:"leftLittleIntermediate",rightThumbMetacarpal:"rightHand",rightThumbProximal:"rightThumbMetacarpal",rightThumbDistal:"rightThumbProximal",rightIndexProximal:"rightHand",rightIndexIntermediate:"rightIndexProximal",rightIndexDistal:"rightIndexIntermediate",rightMiddleProximal:"rightHand",rightMiddleIntermediate:"rightMiddleProximal",rightMiddleDistal:"rightMiddleIntermediate",rightRingProximal:"rightHand",rightRingIntermediate:"rightRingProximal",rightRingDistal:"rightRingIntermediate",rightLittleProximal:"rightHand",rightLittleIntermediate:"rightLittleProximal",rightLittleDistal:"rightLittleIntermediate"};function Nn(e){return e.invert?e.invert():e.inverse(),e}var Et=new Pr.Vector3,Pt=new Pr.Quaternion,ri=class{constructor(e){this.humanBones=e,this.restPose=this.getAbsolutePose()}getAbsolutePose(){let e={};return Object.keys(this.humanBones).forEach(t=>{let r=t,i=this.getBoneNode(r);i&&(Et.copy(i.position),Pt.copy(i.quaternion),e[r]={position:Et.toArray(),rotation:Pt.toArray()})}),e}getPose(){let e={};return Object.keys(this.humanBones).forEach(t=>{let r=t,i=this.getBoneNode(r);if(!i)return;Et.set(0,0,0),Pt.identity();let n=this.restPose[r];n!=null&&n.position&&Et.fromArray(n.position).negate(),n!=null&&n.rotation&&Nn(Pt.fromArray(n.rotation)),Et.add(i.position),Pt.premultiply(i.quaternion),e[r]={position:Et.toArray(),rotation:Pt.toArray()}}),e}setPose(e){Object.entries(e).forEach(([t,r])=>{let i=t,n=this.getBoneNode(i);if(!n)return;let o=this.restPose[i];o&&(r!=null&&r.position&&(n.position.fromArray(r.position),o.position&&n.position.add(Et.fromArray(o.position))),r!=null&&r.rotation&&(n.quaternion.fromArray(r.rotation),o.rotation&&n.quaternion.multiply(Pt.fromArray(o.rotation))))})}resetPose(){Object.entries(this.restPose).forEach(([e,t])=>{let r=this.getBoneNode(e);r&&(t!=null&&t.position&&r.position.fromArray(t.position),t!=null&&t.rotation&&r.quaternion.fromArray(t.rotation))})}getBone(e){var t;return(t=this.humanBones[e])!=null?t:void 0}getBoneNode(e){var t,r;return(r=(t=this.humanBones[e])==null?void 0:t.node)!=null?r:null}},Gr=new Ze.Vector3,Fo=new Ze.Quaternion,ko=new Ze.Vector3,Ki=class Dn extends ri{static _setupTransforms(t){let r=new Ze.Object3D;r.name="VRMHumanoidRig";let i={},n={},o={},s={};Wr.forEach(a=>{var u;let m=t.getBoneNode(a);if(m){let c=new Ze.Vector3,d=new Ze.Quaternion;m.updateWorldMatrix(!0,!1),m.matrixWorld.decompose(c,d,Gr),i[a]=c,n[a]=d,o[a]=m.quaternion.clone();let f=new Ze.Quaternion;(u=m.parent)==null||u.matrixWorld.decompose(Gr,f,Gr),s[a]=f}});let l={};return Wr.forEach(a=>{var u;let m=t.getBoneNode(a);if(m){let c=i[a],d=a,f;for(;f==null&&(d=Bo[d],d!=null);)f=i[d];let p=new Ze.Object3D;p.name="Normalized_"+m.name,(d?(u=l[d])==null?void 0:u.node:r).add(p),p.position.copy(c),f&&p.position.sub(f),l[a]={node:p}}}),{rigBones:l,root:r,parentWorldRotations:s,boneRotations:o}}constructor(t){let{rigBones:r,root:i,parentWorldRotations:n,boneRotations:o}=Dn._setupTransforms(t);super(r),this.original=t,this.root=i,this._parentWorldRotations=n,this._boneRotations=o}update(){Wr.forEach(t=>{let r=this.original.getBoneNode(t);if(r!=null){let i=this.getBoneNode(t),n=this._parentWorldRotations[t],o=Fo.copy(n).invert(),s=this._boneRotations[t];if(r.quaternion.copy(i.quaternion).multiply(n).premultiply(o).multiply(s),t==="hips"){let l=i.getWorldPosition(ko);r.parent.updateWorldMatrix(!0,!1);let a=r.parent.matrixWorld,u=l.applyMatrix4(a.invert());r.position.copy(u)}}})}},en=class Bn{get restPose(){return console.warn("VRMHumanoid: restPose is deprecated. Use either rawRestPose or normalizedRestPose instead."),this.rawRestPose}get rawRestPose(){return this._rawHumanBones.restPose}get normalizedRestPose(){return this._normalizedHumanBones.restPose}get humanBones(){return this._rawHumanBones.humanBones}get rawHumanBones(){return this._rawHumanBones.humanBones}get normalizedHumanBones(){return this._normalizedHumanBones.humanBones}get normalizedHumanBonesRoot(){return this._normalizedHumanBones.root}constructor(t,r){var i;this.autoUpdateHumanBones=(i=r?.autoUpdateHumanBones)!=null?i:!0,this._rawHumanBones=new ri(t),this._normalizedHumanBones=new Ki(this._rawHumanBones)}copy(t){return this.autoUpdateHumanBones=t.autoUpdateHumanBones,this._rawHumanBones=new ri(t.humanBones),this._normalizedHumanBones=new Ki(this._rawHumanBones),this}clone(){return new Bn(this.humanBones,{autoUpdateHumanBones:this.autoUpdateHumanBones}).copy(this)}getAbsolutePose(){return console.warn("VRMHumanoid: getAbsolutePose() is deprecated. Use either getRawAbsolutePose() or getNormalizedAbsolutePose() instead."),this.getRawAbsolutePose()}getRawAbsolutePose(){return this._rawHumanBones.getAbsolutePose()}getNormalizedAbsolutePose(){return this._normalizedHumanBones.getAbsolutePose()}getPose(){return console.warn("VRMHumanoid: getPose() is deprecated. Use either getRawPose() or getNormalizedPose() instead."),this.getRawPose()}getRawPose(){return this._rawHumanBones.getPose()}getNormalizedPose(){return this._normalizedHumanBones.getPose()}setPose(t){return console.warn("VRMHumanoid: setPose() is deprecated. Use either setRawPose() or setNormalizedPose() instead."),this.setRawPose(t)}setRawPose(t){return this._rawHumanBones.setPose(t)}setNormalizedPose(t){return this._normalizedHumanBones.setPose(t)}resetPose(){return console.warn("VRMHumanoid: resetPose() is deprecated. Use either resetRawPose() or resetNormalizedPose() instead."),this.resetRawPose()}resetRawPose(){return this._rawHumanBones.resetPose()}resetNormalizedPose(){return this._normalizedHumanBones.resetPose()}getBone(t){return console.warn("VRMHumanoid: getBone() is deprecated. Use either getRawBone() or getNormalizedBone() instead."),this.getRawBone(t)}getRawBone(t){return this._rawHumanBones.getBone(t)}getNormalizedBone(t){return this._normalizedHumanBones.getBone(t)}getBoneNode(t){return console.warn("VRMHumanoid: getBoneNode() is deprecated. Use either getRawBoneNode() or getNormalizedBoneNode() instead."),this.getRawBoneNode(t)}getRawBoneNode(t){return this._rawHumanBones.getBoneNode(t)}getNormalizedBoneNode(t){return this._normalizedHumanBones.getBoneNode(t)}update(){this.autoUpdateHumanBones&&this._normalizedHumanBones.update()}},zo={Hips:"hips",Spine:"spine",Head:"head",LeftUpperLeg:"leftUpperLeg",LeftLowerLeg:"leftLowerLeg",LeftFoot:"leftFoot",RightUpperLeg:"rightUpperLeg",RightLowerLeg:"rightLowerLeg",RightFoot:"rightFoot",LeftUpperArm:"leftUpperArm",LeftLowerArm:"leftLowerArm",LeftHand:"leftHand",RightUpperArm:"rightUpperArm",RightLowerArm:"rightLowerArm",RightHand:"rightHand"},Wo=new Set(["1.0","1.0-beta"]),tn={leftThumbProximal:"leftThumbMetacarpal",leftThumbIntermediate:"leftThumbProximal",rightThumbProximal:"rightThumbMetacarpal",rightThumbIntermediate:"rightThumbProximal"},Go=class{get name(){return"VRMHumanoidLoaderPlugin"}constructor(e,t){this.parser=e,this.helperRoot=t?.helperRoot,this.autoUpdateHumanBones=t?.autoUpdateHumanBones}afterRoot(e){return te(this,null,function*(){e.userData.vrmHumanoid=yield this._import(e)})}_import(e){return te(this,null,function*(){let t=yield this._v1Import(e);return t||(yield this._v0Import(e))||null})}_v1Import(e){return te(this,null,function*(){var t,r;let i=this.parser.json;if(((t=i.extensionsUsed)==null?void 0:t.indexOf("VRMC_vrm"))===-1)return null;let n=(r=i.extensions)==null?void 0:r.VRMC_vrm;if(!n)return null;let o=n.specVersion;if(!Wo.has(o))return console.warn(`VRMHumanoidLoaderPlugin: Unknown VRMC_vrm specVersion "${o}"`),null;let s=n.humanoid;if(!s)return null;let l=s.humanBones.leftThumbIntermediate!=null||s.humanBones.rightThumbIntermediate!=null,a={};s.humanBones!=null&&(yield Promise.all(Object.entries(s.humanBones).map(m=>te(this,[m],function*([c,d]){let f=c,p=d.node;if(l){let y=tn[f];y!=null&&(f=y)}let v=yield this.parser.getDependency("node",p);if(v==null){console.warn(`A glTF node bound to the humanoid bone ${f} (index = ${p}) does not exist`);return}a[f]={node:v}}))));let u=new en(this._ensureRequiredBonesExist(a),{autoUpdateHumanBones:this.autoUpdateHumanBones});if(e.scene.add(u.normalizedHumanBonesRoot),this.helperRoot){let m=new Ji(u);this.helperRoot.add(m),m.renderOrder=this.helperRoot.renderOrder}return u})}_v0Import(e){return te(this,null,function*(){var t;let r=(t=this.parser.json.extensions)==null?void 0:t.VRM;if(!r)return null;let i=r.humanoid;if(!i)return null;let n={};i.humanBones!=null&&(yield Promise.all(i.humanBones.map(s=>te(this,null,function*(){let l=s.bone,a=s.node;if(l==null||a==null)return;if(a<0){console.warn(`A glTF node index for the humanoid bone ${l} is negative (${a}), ignoring this bone.`);return}let u=yield this.parser.getDependency("node",a);if(u==null){console.warn(`A glTF node bound to the humanoid bone ${l} (index = ${a}) does not exist`);return}let m=tn[l],c=m??l;if(n[c]!=null){console.warn(`Multiple bone entries for ${c} detected (index = ${a}), ignoring duplicated entries.`);return}n[c]={node:u}}))));let o=new en(this._ensureRequiredBonesExist(n),{autoUpdateHumanBones:this.autoUpdateHumanBones});if(e.scene.add(o.normalizedHumanBonesRoot),this.helperRoot){let s=new Ji(o);this.helperRoot.add(s),s.renderOrder=this.helperRoot.renderOrder}return o})}_ensureRequiredBonesExist(e){let t=Object.values(zo).filter(r=>e[r]==null);if(t.length>0)throw new Error(`VRMHumanoidLoaderPlugin: These humanoid bones are required but not exist: ${t.join(", ")}`);return e}},rn=class extends or.BufferGeometry{constructor(){super(),this._currentTheta=0,this._currentRadius=0,this.theta=0,this.radius=0,this._currentTheta=0,this._currentRadius=0,this._attrPos=new or.BufferAttribute(new Float32Array(195),3),this.setAttribute("position",this._attrPos),this._attrIndex=new or.BufferAttribute(new Uint16Array(189),1),this.setIndex(this._attrIndex),this._buildIndex(),this.update()}update(){let e=!1;this._currentTheta!==this.theta&&(this._currentTheta=this.theta,e=!0),this._currentRadius!==this.radius&&(this._currentRadius=this.radius,e=!0),e&&this._buildPosition()}_buildPosition(){this._attrPos.setXYZ(0,0,0,0);for(let e=0;e<64;e++){let t=e/63*this._currentTheta;this._attrPos.setXYZ(e+1,this._currentRadius*Math.sin(t),0,this._currentRadius*Math.cos(t))}this._attrPos.needsUpdate=!0}_buildIndex(){for(let e=0;e<63;e++)this._attrIndex.setXYZ(e*3,0,e+1,e+2);this._attrIndex.needsUpdate=!0}},Yo=class extends dt.BufferGeometry{constructor(){super(),this.radius=0,this._currentRadius=0,this.tail=new dt.Vector3,this._currentTail=new dt.Vector3,this._attrPos=new dt.BufferAttribute(new Float32Array(294),3),this.setAttribute("position",this._attrPos),this._attrIndex=new dt.BufferAttribute(new Uint16Array(194),1),this.setIndex(this._attrIndex),this._buildIndex(),this.update()}update(){let e=!1;this._currentRadius!==this.radius&&(this._currentRadius=this.radius,e=!0),this._currentTail.equals(this.tail)||(this._currentTail.copy(this.tail),e=!0),e&&this._buildPosition()}_buildPosition(){for(let e=0;e<32;e++){let t=e/16*Math.PI;this._attrPos.setXYZ(e,Math.cos(t),Math.sin(t),0),this._attrPos.setXYZ(32+e,0,Math.cos(t),Math.sin(t)),this._attrPos.setXYZ(64+e,Math.sin(t),0,Math.cos(t))}this.scale(this._currentRadius,this._currentRadius,this._currentRadius),this.translate(this._currentTail.x,this._currentTail.y,this._currentTail.z),this._attrPos.setXYZ(96,0,0,0),this._attrPos.setXYZ(97,this._currentTail.x,this._currentTail.y,this._currentTail.z),this._attrPos.needsUpdate=!0}_buildIndex(){for(let e=0;e<32;e++){let t=(e+1)%32;this._attrIndex.setXY(e*2,e,t),this._attrIndex.setXY(64+e*2,32+e,32+t),this._attrIndex.setXY(128+e*2,64+e,64+t)}this._attrIndex.setXY(192,96,97),this._attrIndex.needsUpdate=!0}},gr=new ae.Quaternion,nn=new ae.Quaternion,er=new ae.Vector3,on=new ae.Vector3,an=Math.sqrt(2)/2,jo=new ae.Quaternion(0,0,-an,an),Qo=new ae.Vector3(0,1,0),Xo=class extends ae.Group{constructor(e){super(),this.matrixAutoUpdate=!1,this.vrmLookAt=e;{let t=new rn;t.radius=.5;let r=new ae.MeshBasicMaterial({color:65280,transparent:!0,opacity:.5,side:ae.DoubleSide,depthTest:!1,depthWrite:!1});this._meshPitch=new ae.Mesh(t,r),this.add(this._meshPitch)}{let t=new rn;t.radius=.5;let r=new ae.MeshBasicMaterial({color:16711680,transparent:!0,opacity:.5,side:ae.DoubleSide,depthTest:!1,depthWrite:!1});this._meshYaw=new ae.Mesh(t,r),this.add(this._meshYaw)}{let t=new Yo;t.radius=.1;let r=new ae.LineBasicMaterial({color:16777215,depthTest:!1,depthWrite:!1});this._lineTarget=new ae.LineSegments(t,r),this._lineTarget.frustumCulled=!1,this.add(this._lineTarget)}}dispose(){this._meshYaw.geometry.dispose(),this._meshYaw.material.dispose(),this._meshPitch.geometry.dispose(),this._meshPitch.material.dispose(),this._lineTarget.geometry.dispose(),this._lineTarget.material.dispose()}updateMatrixWorld(e){let t=ae.MathUtils.DEG2RAD*this.vrmLookAt.yaw;this._meshYaw.geometry.theta=t,this._meshYaw.geometry.update();let r=ae.MathUtils.DEG2RAD*this.vrmLookAt.pitch;this._meshPitch.geometry.theta=r,this._meshPitch.geometry.update(),this.vrmLookAt.getLookAtWorldPosition(er),this.vrmLookAt.getLookAtWorldQuaternion(gr),gr.multiply(this.vrmLookAt.getFaceFrontQuaternion(nn)),this._meshYaw.position.copy(er),this._meshYaw.quaternion.copy(gr),this._meshPitch.position.copy(er),this._meshPitch.quaternion.copy(gr),this._meshPitch.quaternion.multiply(nn.setFromAxisAngle(Qo,t)),this._meshPitch.quaternion.multiply(jo);let{target:i,autoUpdate:n}=this.vrmLookAt;i!=null&&n&&(i.getWorldPosition(on).sub(er),this._lineTarget.geometry.tail.copy(on),this._lineTarget.geometry.update(),this._lineTarget.position.copy(er)),super.updateMatrixWorld(e)}},qo=new li.Vector3,$o=new li.Vector3;function ii(e,t){return e.matrixWorld.decompose(qo,t,$o),t}function _r(e){return[Math.atan2(-e.z,e.x),Math.atan2(e.y,Math.sqrt(e.x*e.x+e.z*e.z))]}function sn(e){let t=Math.round(e/2/Math.PI);return e-2*Math.PI*t}var ln=new xe.Vector3(0,0,1),Zo=new xe.Vector3,Jo=new xe.Vector3,Ko=new xe.Vector3,ea=new xe.Quaternion,Yr=new xe.Quaternion,un=new xe.Quaternion,ta=new xe.Quaternion,jr=new xe.Euler,Fn=class kn{constructor(t,r){this.offsetFromHeadBone=new xe.Vector3,this.autoUpdate=!0,this.faceFront=new xe.Vector3(0,0,1),this.humanoid=t,this.applier=r,this._yaw=0,this._pitch=0,this._needsUpdate=!0,this._restHeadWorldQuaternion=this.getLookAtWorldQuaternion(new xe.Quaternion)}get yaw(){return this._yaw}set yaw(t){this._yaw=t,this._needsUpdate=!0}get pitch(){return this._pitch}set pitch(t){this._pitch=t,this._needsUpdate=!0}get euler(){return console.warn("VRMLookAt: euler is deprecated. use getEuler() instead."),this.getEuler(new xe.Euler)}getEuler(t){return t.set(xe.MathUtils.DEG2RAD*this._pitch,xe.MathUtils.DEG2RAD*this._yaw,0,"YXZ")}copy(t){if(this.humanoid!==t.humanoid)throw new Error("VRMLookAt: humanoid must be same in order to copy");return this.offsetFromHeadBone.copy(t.offsetFromHeadBone),this.applier=t.applier,this.autoUpdate=t.autoUpdate,this.target=t.target,this.faceFront.copy(t.faceFront),this}clone(){return new kn(this.humanoid,this.applier).copy(this)}reset(){this._yaw=0,this._pitch=0,this._needsUpdate=!0}getLookAtWorldPosition(t){let r=this.humanoid.getRawBoneNode("head");return t.copy(this.offsetFromHeadBone).applyMatrix4(r.matrixWorld)}getLookAtWorldQuaternion(t){let r=this.humanoid.getRawBoneNode("head");return ii(r,t)}getFaceFrontQuaternion(t){if(this.faceFront.distanceToSquared(ln)<.01)return t.copy(this._restHeadWorldQuaternion).invert();let[r,i]=_r(this.faceFront);return jr.set(0,.5*Math.PI+r,i,"YZX"),t.setFromEuler(jr).premultiply(ta.copy(this._restHeadWorldQuaternion).invert())}getLookAtWorldDirection(t){return this.getLookAtWorldQuaternion(Yr),this.getFaceFrontQuaternion(un),t.copy(ln).applyQuaternion(Yr).applyQuaternion(un).applyEuler(this.getEuler(jr))}lookAt(t){let r=ea.copy(this._restHeadWorldQuaternion).multiply(Nn(this.getLookAtWorldQuaternion(Yr))),i=this.getLookAtWorldPosition(Jo),n=Ko.copy(t).sub(i).applyQuaternion(r).normalize(),[o,s]=_r(this.faceFront),[l,a]=_r(n),u=sn(l-o),m=sn(s-a);this._yaw=xe.MathUtils.RAD2DEG*u,this._pitch=xe.MathUtils.RAD2DEG*m,this._needsUpdate=!0}update(t){this.target!=null&&this.autoUpdate&&this.lookAt(this.target.getWorldPosition(Zo)),this._needsUpdate&&(this._needsUpdate=!1,this.applier.applyYawPitch(this._yaw,this._pitch))}};Fn.EULER_ORDER="YXZ";var ra=Fn,ia=new ve.Vector3(0,0,1),Je=new ve.Quaternion,Nt=new ve.Quaternion,De=new ve.Euler(0,0,0,"YXZ"),xr=class{constructor(e,t,r,i,n){this.humanoid=e,this.rangeMapHorizontalInner=t,this.rangeMapHorizontalOuter=r,this.rangeMapVerticalDown=i,this.rangeMapVerticalUp=n,this.faceFront=new ve.Vector3(0,0,1),this._restQuatLeftEye=new ve.Quaternion,this._restQuatRightEye=new ve.Quaternion,this._restLeftEyeParentWorldQuat=new ve.Quaternion,this._restRightEyeParentWorldQuat=new ve.Quaternion;let o=this.humanoid.getRawBoneNode("leftEye"),s=this.humanoid.getRawBoneNode("rightEye");o&&(this._restQuatLeftEye.copy(o.quaternion),ii(o.parent,this._restLeftEyeParentWorldQuat)),s&&(this._restQuatRightEye.copy(s.quaternion),ii(s.parent,this._restRightEyeParentWorldQuat))}applyYawPitch(e,t){let r=this.humanoid.getRawBoneNode("leftEye"),i=this.humanoid.getRawBoneNode("rightEye"),n=this.humanoid.getNormalizedBoneNode("leftEye"),o=this.humanoid.getNormalizedBoneNode("rightEye");r&&(t<0?De.x=-ve.MathUtils.DEG2RAD*this.rangeMapVerticalDown.map(-t):De.x=ve.MathUtils.DEG2RAD*this.rangeMapVerticalUp.map(t),e<0?De.y=-ve.MathUtils.DEG2RAD*this.rangeMapHorizontalInner.map(-e):De.y=ve.MathUtils.DEG2RAD*this.rangeMapHorizontalOuter.map(e),Je.setFromEuler(De),this._getWorldFaceFrontQuat(Nt),n.quaternion.copy(Nt).multiply(Je).multiply(Nt.invert()),Je.copy(this._restLeftEyeParentWorldQuat),r.quaternion.copy(n.quaternion).multiply(Je).premultiply(Je.invert()).multiply(this._restQuatLeftEye)),i&&(t<0?De.x=-ve.MathUtils.DEG2RAD*this.rangeMapVerticalDown.map(-t):De.x=ve.MathUtils.DEG2RAD*this.rangeMapVerticalUp.map(t),e<0?De.y=-ve.MathUtils.DEG2RAD*this.rangeMapHorizontalOuter.map(-e):De.y=ve.MathUtils.DEG2RAD*this.rangeMapHorizontalInner.map(e),Je.setFromEuler(De),this._getWorldFaceFrontQuat(Nt),o.quaternion.copy(Nt).multiply(Je).multiply(Nt.invert()),Je.copy(this._restRightEyeParentWorldQuat),i.quaternion.copy(o.quaternion).multiply(Je).premultiply(Je.invert()).multiply(this._restQuatRightEye))}lookAt(e){console.warn("VRMLookAtBoneApplier: lookAt() is deprecated. use apply() instead.");let t=ve.MathUtils.RAD2DEG*e.y,r=ve.MathUtils.RAD2DEG*e.x;this.applyYawPitch(t,r)}_getWorldFaceFrontQuat(e){if(this.faceFront.distanceToSquared(ia)<.01)return e.identity();let[t,r]=_r(this.faceFront);return De.set(0,.5*Math.PI+t,r,"YZX"),e.setFromEuler(De)}};xr.type="bone";var ni=class{constructor(e,t,r,i,n){this.expressions=e,this.rangeMapHorizontalInner=t,this.rangeMapHorizontalOuter=r,this.rangeMapVerticalDown=i,this.rangeMapVerticalUp=n}applyYawPitch(e,t){t<0?(this.expressions.setValue("lookDown",0),this.expressions.setValue("lookUp",this.rangeMapVerticalUp.map(-t))):(this.expressions.setValue("lookUp",0),this.expressions.setValue("lookDown",this.rangeMapVerticalDown.map(t))),e<0?(this.expressions.setValue("lookLeft",0),this.expressions.setValue("lookRight",this.rangeMapHorizontalOuter.map(-e))):(this.expressions.setValue("lookRight",0),this.expressions.setValue("lookLeft",this.rangeMapHorizontalOuter.map(e)))}lookAt(e){console.warn("VRMLookAtBoneApplier: lookAt() is deprecated. use apply() instead.");let t=ei.MathUtils.RAD2DEG*e.y,r=ei.MathUtils.RAD2DEG*e.x;this.applyYawPitch(t,r)}};ni.type="expression";var hn=class{constructor(e,t){this.inputMaxValue=e,this.outputScale=t}map(e){return this.outputScale*bn(e/this.inputMaxValue)}},na=new Set(["1.0","1.0-beta"]),vr=.01,oa=class{get name(){return"VRMLookAtLoaderPlugin"}constructor(e,t){this.parser=e,this.helperRoot=t?.helperRoot}afterRoot(e){return te(this,null,function*(){let t=e.userData.vrmHumanoid;if(t===null)return;if(t===void 0)throw new Error("VRMLookAtLoaderPlugin: vrmHumanoid is undefined. VRMHumanoidLoaderPlugin have to be used first");let r=e.userData.vrmExpressionManager;if(r!==null){if(r===void 0)throw new Error("VRMLookAtLoaderPlugin: vrmExpressionManager is undefined. VRMExpressionLoaderPlugin have to be used first");e.userData.vrmLookAt=yield this._import(e,t,r)}})}_import(e,t,r){return te(this,null,function*(){if(t==null||r==null)return null;let i=yield this._v1Import(e,t,r);return i||(yield this._v0Import(e,t,r))||null})}_v1Import(e,t,r){return te(this,null,function*(){var i,n,o;let s=this.parser.json;if(((i=s.extensionsUsed)==null?void 0:i.indexOf("VRMC_vrm"))===-1)return null;let l=(n=s.extensions)==null?void 0:n.VRMC_vrm;if(!l)return null;let a=l.specVersion;if(!na.has(a))return console.warn(`VRMLookAtLoaderPlugin: Unknown VRMC_vrm specVersion "${a}"`),null;let u=l.lookAt;if(!u)return null;let m=u.type==="expression"?1:10,c=this._v1ImportRangeMap(u.rangeMapHorizontalInner,m),d=this._v1ImportRangeMap(u.rangeMapHorizontalOuter,m),f=this._v1ImportRangeMap(u.rangeMapVerticalDown,m),p=this._v1ImportRangeMap(u.rangeMapVerticalUp,m),v;u.type==="expression"?v=new ni(r,c,d,f,p):v=new xr(t,c,d,f,p);let y=this._importLookAt(t,v);return y.offsetFromHeadBone.fromArray((o=u.offsetFromHeadBone)!=null?o:[0,.06,0]),y})}_v1ImportRangeMap(e,t){var r,i;let n=(r=e?.inputMaxValue)!=null?r:90,o=(i=e?.outputScale)!=null?i:t;return n<vr&&(console.warn("VRMLookAtLoaderPlugin: inputMaxValue of a range map is too small. Consider reviewing the range map!"),n=vr),new hn(n,o)}_v0Import(e,t,r){return te(this,null,function*(){var i,n,o,s;let l=(i=this.parser.json.extensions)==null?void 0:i.VRM;if(!l)return null;let a=l.firstPerson;if(!a)return null;let u=a.lookAtTypeName==="BlendShape"?1:10,m=this._v0ImportDegreeMap(a.lookAtHorizontalInner,u),c=this._v0ImportDegreeMap(a.lookAtHorizontalOuter,u),d=this._v0ImportDegreeMap(a.lookAtVerticalDown,u),f=this._v0ImportDegreeMap(a.lookAtVerticalUp,u),p;a.lookAtTypeName==="BlendShape"?p=new ni(r,m,c,d,f):p=new xr(t,m,c,d,f);let v=this._importLookAt(t,p);return a.firstPersonBoneOffset?v.offsetFromHeadBone.set((n=a.firstPersonBoneOffset.x)!=null?n:0,(o=a.firstPersonBoneOffset.y)!=null?o:.06,-((s=a.firstPersonBoneOffset.z)!=null?s:0)):v.offsetFromHeadBone.set(0,.06,0),v.faceFront.set(0,0,-1),p instanceof xr&&p.faceFront.set(0,0,-1),v})}_v0ImportDegreeMap(e,t){var r,i;let n=e?.curve;JSON.stringify(n)!=="[0,0,0,1,1,1,1,0]"&&console.warn("Curves of LookAtDegreeMap defined in VRM 0.0 are not supported");let o=(r=e?.xRange)!=null?r:90,s=(i=e?.yRange)!=null?i:t;return o<vr&&(console.warn("VRMLookAtLoaderPlugin: xRange of a degree map is too small. Consider reviewing the degree map!"),o=vr),new hn(o,s)}_importLookAt(e,t){let r=new ra(e,t);if(this.helperRoot){let i=new Xo(r);this.helperRoot.add(i),i.renderOrder=this.helperRoot.renderOrder}return r}};function aa(e,t){return typeof e!="string"||e===""?"":(/^https?:\/\//i.test(t)&&/^\//.test(e)&&(t=t.replace(/(^https?:\/\/[^/]+).*/i,"$1")),/^(https?:)?\/\//i.test(e)||/^data:.*,.*$/i.test(e)||/^blob:.*$/i.test(e)?e:t+e)}var sa=new Set(["1.0","1.0-beta"]),la=class{get name(){return"VRMMetaLoaderPlugin"}constructor(e,t){var r,i,n;this.parser=e,this.needThumbnailImage=(r=t?.needThumbnailImage)!=null?r:!1,this.acceptLicenseUrls=(i=t?.acceptLicenseUrls)!=null?i:["https://vrm.dev/licenses/1.0/"],this.acceptV0Meta=(n=t?.acceptV0Meta)!=null?n:!0}afterRoot(e){return te(this,null,function*(){e.userData.vrmMeta=yield this._import(e)})}_import(e){return te(this,null,function*(){let t=yield this._v1Import(e);if(t!=null)return t;let r=yield this._v0Import(e);return r??null})}_v1Import(e){return te(this,null,function*(){var t,r,i;let n=this.parser.json;if(((t=n.extensionsUsed)==null?void 0:t.indexOf("VRMC_vrm"))===-1)return null;let o=(r=n.extensions)==null?void 0:r.VRMC_vrm;if(o==null)return null;let s=o.specVersion;if(!sa.has(s))return console.warn(`VRMMetaLoaderPlugin: Unknown VRMC_vrm specVersion "${s}"`),null;let l=o.meta;if(!l)return null;let a=l.licenseUrl;if(!new Set(this.acceptLicenseUrls).has(a))throw new Error(`VRMMetaLoaderPlugin: The license url "${a}" is not accepted`);let u;return this.needThumbnailImage&&l.thumbnailImage!=null&&(u=(i=yield this._extractGLTFImage(l.thumbnailImage))!=null?i:void 0),{metaVersion:"1",name:l.name,version:l.version,authors:l.authors,copyrightInformation:l.copyrightInformation,contactInformation:l.contactInformation,references:l.references,thirdPartyLicenses:l.thirdPartyLicenses,thumbnailImage:u,licenseUrl:l.licenseUrl,avatarPermission:l.avatarPermission,allowExcessivelyViolentUsage:l.allowExcessivelyViolentUsage,allowExcessivelySexualUsage:l.allowExcessivelySexualUsage,commercialUsage:l.commercialUsage,allowPoliticalOrReligiousUsage:l.allowPoliticalOrReligiousUsage,allowAntisocialOrHateUsage:l.allowAntisocialOrHateUsage,creditNotation:l.creditNotation,allowRedistribution:l.allowRedistribution,modification:l.modification,otherLicenseUrl:l.otherLicenseUrl}})}_v0Import(e){return te(this,null,function*(){var t;let r=(t=this.parser.json.extensions)==null?void 0:t.VRM;if(!r)return null;let i=r.meta;if(!i)return null;if(!this.acceptV0Meta)throw new Error("VRMMetaLoaderPlugin: Attempted to load VRM0.0 meta but acceptV0Meta is false");let n;return this.needThumbnailImage&&i.texture!=null&&i.texture!==-1&&(n=yield this.parser.getDependency("texture",i.texture)),{metaVersion:"0",allowedUserName:i.allowedUserName,author:i.author,commercialUssageName:i.commercialUssageName,contactInformation:i.contactInformation,licenseName:i.licenseName,otherLicenseUrl:i.otherLicenseUrl,otherPermissionUrl:i.otherPermissionUrl,reference:i.reference,sexualUssageName:i.sexualUssageName,texture:n??void 0,title:i.title,version:i.version,violentUssageName:i.violentUssageName}})}_extractGLTFImage(e){return te(this,null,function*(){var t;let r=(t=this.parser.json.images)==null?void 0:t[e];if(r==null)return console.warn(`VRMMetaLoaderPlugin: Attempt to use images[${e}] of glTF as a thumbnail but the image doesn't exist`),null;let i=r.uri;if(r.bufferView!=null){let n=yield this.parser.getDependency("bufferView",r.bufferView),o=new Blob([n],{type:r.mimeType});i=URL.createObjectURL(o)}return i==null?(console.warn(`VRMMetaLoaderPlugin: Attempt to use images[${e}] of glTF as a thumbnail but the image couldn't load properly`),null):yield new Sn.ImageLoader().loadAsync(aa(i,this.parser.options.path)).catch(n=>(console.error(n),console.warn("VRMMetaLoaderPlugin: Failed to load a thumbnail image"),null))})}},ua=class{constructor(e){this.scene=e.scene,this.meta=e.meta,this.humanoid=e.humanoid,this.expressionManager=e.expressionManager,this.firstPerson=e.firstPerson,this.lookAt=e.lookAt}update(e){this.humanoid.update(),this.lookAt&&this.lookAt.update(e),this.expressionManager&&this.expressionManager.update()}};var ha=class extends ua{constructor(e){super(e),this.materials=e.materials,this.springBoneManager=e.springBoneManager,this.nodeConstraintManager=e.nodeConstraintManager}update(e){super.update(e),this.nodeConstraintManager&&this.nodeConstraintManager.update(),this.springBoneManager&&this.springBoneManager.update(e),this.materials&&this.materials.forEach(t=>{t.update&&t.update(e)})}},da=Object.defineProperty,dn=Object.getOwnPropertySymbols,ca=Object.prototype.hasOwnProperty,pa=Object.prototype.propertyIsEnumerable,cn=(e,t,r)=>t in e?da(e,t,{enumerable:!0,configurable:!0,writable:!0,value:r}):e[t]=r,pn=(e,t)=>{for(var r in t||(t={}))ca.call(t,r)&&cn(e,r,t[r]);if(dn)for(var r of dn(t))pa.call(t,r)&&cn(e,r,t[r]);return e},St=(e,t,r)=>new Promise((i,n)=>{var o=a=>{try{l(r.next(a))}catch(u){n(u)}},s=a=>{try{l(r.throw(a))}catch(u){n(u)}},l=a=>a.done?i(a.value):Promise.resolve(a.value).then(o,s);l((r=r.apply(e,t)).next())}),ma={"":3e3,srgb:3001};function fa(e,t){parseInt(Wn.REVISION,10)>=152?e.colorSpace=t:e.encoding=ma[t]}var ga=class{get pending(){return Promise.all(this._pendings)}constructor(e,t){this._parser=e,this._materialParams=t,this._pendings=[]}assignPrimitive(e,t){t!=null&&(this._materialParams[e]=t)}assignColor(e,t,r){if(t!=null){let i=new zn.Color().fromArray(t);r&&i.convertSRGBToLinear(),this._materialParams[e]=i}}assignTexture(e,t,r){return St(this,null,function*(){let i=St(this,null,function*(){if(t!=null){let n=yield this._parser.assignTexture(this._materialParams,e,t);if(n==null){console.warn("GLTFMToonMaterialParamsAssignHelper: Failed to load texture. The rendering result may be wrong");return}r&&fa(n,"srgb")}});return this._pendings.push(i),i})}assignTextureByIndex(e,t,r){return St(this,null,function*(){return this.assignTexture(e,t!=null?{index:t}:void 0,r)})}},va=`// #define PHONG

varying vec3 vViewPosition;

#ifndef FLAT_SHADED
  varying vec3 vNormal;
#endif

#include <common>

// #include <uv_pars_vertex>
#ifdef MTOON_USE_UV
  varying vec2 vUv;

  // COMPAT: pre-r151 uses a common uvTransform
  #if THREE_VRM_THREE_REVISION < 151
    uniform mat3 uvTransform;
  #endif
#endif

// #include <uv2_pars_vertex>
// COMAPT: pre-r151 uses uv2 for lightMap and aoMap
#if THREE_VRM_THREE_REVISION < 151
  #if defined( USE_LIGHTMAP ) || defined( USE_AOMAP )
    attribute vec2 uv2;
    varying vec2 vUv2;
    uniform mat3 uv2Transform;
  #endif
#endif

// #include <displacementmap_pars_vertex>
// #include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>

#ifdef USE_OUTLINEWIDTHMULTIPLYTEXTURE
  uniform sampler2D outlineWidthMultiplyTexture;
  uniform mat3 outlineWidthMultiplyTextureUvTransform;
#endif

uniform float outlineWidthFactor;

void main() {

  // #include <uv_vertex>
  #ifdef MTOON_USE_UV
    // COMPAT: pre-r151 uses a common uvTransform
    #if THREE_VRM_THREE_REVISION >= 151
      vUv = uv;
    #else
      vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
    #endif
  #endif

  // #include <uv2_vertex>
  // COMAPT: pre-r151 uses uv2 for lightMap and aoMap
  #if THREE_VRM_THREE_REVISION < 151
    #if defined( USE_LIGHTMAP ) || defined( USE_AOMAP )
      vUv2 = ( uv2Transform * vec3( uv2, 1 ) ).xy;
    #endif
  #endif

  #include <color_vertex>

  #include <beginnormal_vertex>
  #include <morphnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>

  // we need this to compute the outline properly
  objectNormal = normalize( objectNormal );

  #include <defaultnormal_vertex>

  #ifndef FLAT_SHADED // Normal computed with derivatives when FLAT_SHADED
    vNormal = normalize( transformedNormal );
  #endif

  #include <begin_vertex>

  #include <morphtarget_vertex>
  #include <skinning_vertex>
  // #include <displacementmap_vertex>
  #include <project_vertex>
  #include <logdepthbuf_vertex>
  #include <clipping_planes_vertex>

  vViewPosition = - mvPosition.xyz;

  #ifdef OUTLINE
    float worldNormalLength = length( transformedNormal );
    vec3 outlineOffset = outlineWidthFactor * worldNormalLength * objectNormal;

    #ifdef USE_OUTLINEWIDTHMULTIPLYTEXTURE
      vec2 outlineWidthMultiplyTextureUv = ( outlineWidthMultiplyTextureUvTransform * vec3( vUv, 1 ) ).xy;
      float outlineTex = texture2D( outlineWidthMultiplyTexture, outlineWidthMultiplyTextureUv ).g;
      outlineOffset *= outlineTex;
    #endif

    #ifdef OUTLINE_WIDTH_SCREEN
      outlineOffset *= vViewPosition.z / projectionMatrix[ 1 ].y;
    #endif

    gl_Position = projectionMatrix * modelViewMatrix * vec4( outlineOffset + transformed, 1.0 );

    gl_Position.z += 1E-6 * gl_Position.w; // anti-artifact magic
  #endif

  #include <worldpos_vertex>
  // #include <envmap_vertex>
  #include <shadowmap_vertex>
  #include <fog_vertex>

}`,Ma=`// #define PHONG

uniform vec3 litFactor;

uniform float opacity;

uniform vec3 shadeColorFactor;
#ifdef USE_SHADEMULTIPLYTEXTURE
  uniform sampler2D shadeMultiplyTexture;
  uniform mat3 shadeMultiplyTextureUvTransform;
#endif

uniform float shadingShiftFactor;
uniform float shadingToonyFactor;

#ifdef USE_SHADINGSHIFTTEXTURE
  uniform sampler2D shadingShiftTexture;
  uniform mat3 shadingShiftTextureUvTransform;
  uniform float shadingShiftTextureScale;
#endif

uniform float giEqualizationFactor;

uniform vec3 parametricRimColorFactor;
#ifdef USE_RIMMULTIPLYTEXTURE
  uniform sampler2D rimMultiplyTexture;
  uniform mat3 rimMultiplyTextureUvTransform;
#endif
uniform float rimLightingMixFactor;
uniform float parametricRimFresnelPowerFactor;
uniform float parametricRimLiftFactor;

#ifdef USE_MATCAPTEXTURE
  uniform vec3 matcapFactor;
  uniform sampler2D matcapTexture;
  uniform mat3 matcapTextureUvTransform;
#endif

uniform vec3 emissive;
uniform float emissiveIntensity;

uniform vec3 outlineColorFactor;
uniform float outlineLightingMixFactor;

#ifdef USE_UVANIMATIONMASKTEXTURE
  uniform sampler2D uvAnimationMaskTexture;
  uniform mat3 uvAnimationMaskTextureUvTransform;
#endif

uniform float uvAnimationScrollXOffset;
uniform float uvAnimationScrollYOffset;
uniform float uvAnimationRotationPhase;

#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>

// #include <uv_pars_fragment>
#if ( defined( MTOON_USE_UV ) && !defined( MTOON_UVS_VERTEX_ONLY ) )
  varying vec2 vUv;
#endif

// #include <uv2_pars_fragment>
// COMAPT: pre-r151 uses uv2 for lightMap and aoMap
#if THREE_VRM_THREE_REVISION < 151
  #if defined( USE_LIGHTMAP ) || defined( USE_AOMAP )
    varying vec2 vUv2;
  #endif
#endif

#include <map_pars_fragment>

#ifdef USE_MAP
  uniform mat3 mapUvTransform;
#endif

// #include <alphamap_pars_fragment>

#include <alphatest_pars_fragment>

#include <aomap_pars_fragment>
// #include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>

#ifdef USE_EMISSIVEMAP
  uniform mat3 emissiveMapUvTransform;
#endif

// #include <envmap_common_pars_fragment>
// #include <envmap_pars_fragment>
// #include <cube_uv_reflection_fragment>
#include <fog_pars_fragment>

// #include <bsdfs>
// COMPAT: pre-r151 doesn't have BRDF_Lambert in <common>
#if THREE_VRM_THREE_REVISION < 151
  vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
    return RECIPROCAL_PI * diffuseColor;
  }
#endif

#include <lights_pars_begin>

#include <normal_pars_fragment>

// #include <lights_phong_pars_fragment>
varying vec3 vViewPosition;

struct MToonMaterial {
  vec3 diffuseColor;
  vec3 shadeColor;
  float shadingShift;
};

float linearstep( float a, float b, float t ) {
  return clamp( ( t - a ) / ( b - a ), 0.0, 1.0 );
}

/**
 * Convert NdotL into toon shading factor using shadingShift and shadingToony
 */
float getShading(
  const in float dotNL,
  const in float shadow,
  const in float shadingShift
) {
  float shading = dotNL;
  shading = shading + shadingShift;
  shading = linearstep( -1.0 + shadingToonyFactor, 1.0 - shadingToonyFactor, shading );
  shading *= shadow;
  return shading;
}

/**
 * Mix diffuseColor and shadeColor using shading factor and light color
 */
vec3 getDiffuse(
  const in MToonMaterial material,
  const in float shading,
  in vec3 lightColor
) {
  #ifdef DEBUG_LITSHADERATE
    return vec3( BRDF_Lambert( shading * lightColor ) );
  #endif

  vec3 col = lightColor * BRDF_Lambert( mix( material.shadeColor, material.diffuseColor, shading ) );

  // The "comment out if you want to PBR absolutely" line
  #ifdef V0_COMPAT_SHADE
    col = min( col, material.diffuseColor );
  #endif

  return col;
}

// COMPAT: pre-r156 uses a struct GeometricContext
#if THREE_VRM_THREE_REVISION >= 157
  void RE_Direct_MToon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in MToonMaterial material, const in float shadow, inout ReflectedLight reflectedLight ) {
    float dotNL = clamp( dot( geometryNormal, directLight.direction ), -1.0, 1.0 );
    vec3 irradiance = directLight.color;

    // directSpecular will be used for rim lighting, not an actual specular
    reflectedLight.directSpecular += irradiance;

    irradiance *= dotNL;

    float shading = getShading( dotNL, shadow, material.shadingShift );

    // toon shaded diffuse
    reflectedLight.directDiffuse += getDiffuse( material, shading, directLight.color );
  }

  void RE_IndirectDiffuse_MToon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in MToonMaterial material, inout ReflectedLight reflectedLight ) {
    // indirect diffuse will use diffuseColor, no shadeColor involved
    reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );

    // directSpecular will be used for rim lighting, not an actual specular
    reflectedLight.directSpecular += irradiance;
  }
#else
  void RE_Direct_MToon( const in IncidentLight directLight, const in GeometricContext geometry, const in MToonMaterial material, const in float shadow, inout ReflectedLight reflectedLight ) {
    float dotNL = clamp( dot( geometry.normal, directLight.direction ), -1.0, 1.0 );
    vec3 irradiance = directLight.color;

    // directSpecular will be used for rim lighting, not an actual specular
    reflectedLight.directSpecular += irradiance;

    irradiance *= dotNL;

    float shading = getShading( dotNL, shadow, material.shadingShift );

    // toon shaded diffuse
    reflectedLight.directDiffuse += getDiffuse( material, shading, directLight.color );
  }

  void RE_IndirectDiffuse_MToon( const in vec3 irradiance, const in GeometricContext geometry, const in MToonMaterial material, inout ReflectedLight reflectedLight ) {
    // indirect diffuse will use diffuseColor, no shadeColor involved
    reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );

    // directSpecular will be used for rim lighting, not an actual specular
    reflectedLight.directSpecular += irradiance;
  }
#endif

#define RE_Direct RE_Direct_MToon
#define RE_IndirectDiffuse RE_IndirectDiffuse_MToon
#define Material_LightProbeLOD( material ) (0)

#include <shadowmap_pars_fragment>
// #include <bumpmap_pars_fragment>

// #include <normalmap_pars_fragment>
#ifdef USE_NORMALMAP

  uniform sampler2D normalMap;
  uniform mat3 normalMapUvTransform;
  uniform vec2 normalScale;

#endif

// COMPAT: pre-r151
// USE_NORMALMAP_OBJECTSPACE used to be OBJECTSPACE_NORMALMAP in pre-r151
#if defined( USE_NORMALMAP_OBJECTSPACE ) || defined( OBJECTSPACE_NORMALMAP )

  uniform mat3 normalMatrix;

#endif

// COMPAT: pre-r151
// USE_NORMALMAP_TANGENTSPACE used to be TANGENTSPACE_NORMALMAP in pre-r151
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( TANGENTSPACE_NORMALMAP ) )

  // Per-Pixel Tangent Space Normal Mapping
  // http://hacksoflife.blogspot.ch/2009/11/per-pixel-tangent-space-normal-mapping.html

  // three-vrm specific change: it requires \`uv\` as an input in order to support uv scrolls

  // Temporary compat against shader change @ Three.js r126, r151
  #if THREE_VRM_THREE_REVISION >= 151

    mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {

      vec3 q0 = dFdx( eye_pos.xyz );
      vec3 q1 = dFdy( eye_pos.xyz );
      vec2 st0 = dFdx( uv.st );
      vec2 st1 = dFdy( uv.st );

      vec3 N = surf_norm;

      vec3 q1perp = cross( q1, N );
      vec3 q0perp = cross( N, q0 );

      vec3 T = q1perp * st0.x + q0perp * st1.x;
      vec3 B = q1perp * st0.y + q0perp * st1.y;

      float det = max( dot( T, T ), dot( B, B ) );
      float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );

      return mat3( T * scale, B * scale, N );

    }

  #else

    vec3 perturbNormal2Arb( vec2 uv, vec3 eye_pos, vec3 surf_norm, vec3 mapN, float faceDirection ) {

      vec3 q0 = vec3( dFdx( eye_pos.x ), dFdx( eye_pos.y ), dFdx( eye_pos.z ) );
      vec3 q1 = vec3( dFdy( eye_pos.x ), dFdy( eye_pos.y ), dFdy( eye_pos.z ) );
      vec2 st0 = dFdx( uv.st );
      vec2 st1 = dFdy( uv.st );

      vec3 N = normalize( surf_norm );

      vec3 q1perp = cross( q1, N );
      vec3 q0perp = cross( N, q0 );

      vec3 T = q1perp * st0.x + q0perp * st1.x;
      vec3 B = q1perp * st0.y + q0perp * st1.y;

      // three-vrm specific change: Workaround for the issue that happens when delta of uv = 0.0
      // TODO: Is this still required? Or shall I make a PR about it?
      if ( length( T ) == 0.0 || length( B ) == 0.0 ) {
        return surf_norm;
      }

      float det = max( dot( T, T ), dot( B, B ) );
      float scale = ( det == 0.0 ) ? 0.0 : faceDirection * inversesqrt( det );

      return normalize( T * ( mapN.x * scale ) + B * ( mapN.y * scale ) + N * mapN.z );

    }

  #endif

#endif

// #include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>

// == post correction ==========================================================
void postCorrection() {
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
  #include <premultiplied_alpha_fragment>
  #include <dithering_fragment>
}

// == main procedure ===========================================================
void main() {
  #include <clipping_planes_fragment>

  vec2 uv = vec2(0.5, 0.5);

  #if ( defined( MTOON_USE_UV ) && !defined( MTOON_UVS_VERTEX_ONLY ) )
    uv = vUv;

    float uvAnimMask = 1.0;
    #ifdef USE_UVANIMATIONMASKTEXTURE
      vec2 uvAnimationMaskTextureUv = ( uvAnimationMaskTextureUvTransform * vec3( uv, 1 ) ).xy;
      uvAnimMask = texture2D( uvAnimationMaskTexture, uvAnimationMaskTextureUv ).b;
    #endif

    float uvRotCos = cos( uvAnimationRotationPhase * uvAnimMask );
    float uvRotSin = sin( uvAnimationRotationPhase * uvAnimMask );
    uv = mat2( uvRotCos, -uvRotSin, uvRotSin, uvRotCos ) * ( uv - 0.5 ) + 0.5;
    uv = uv + vec2( uvAnimationScrollXOffset, uvAnimationScrollYOffset ) * uvAnimMask;
  #endif

  #ifdef DEBUG_UV
    gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
    #if ( defined( MTOON_USE_UV ) && !defined( MTOON_UVS_VERTEX_ONLY ) )
      gl_FragColor = vec4( uv, 0.0, 1.0 );
    #endif
    return;
  #endif

  vec4 diffuseColor = vec4( litFactor, opacity );
  ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
  vec3 totalEmissiveRadiance = emissive * emissiveIntensity;

  #include <logdepthbuf_fragment>

  // #include <map_fragment>
  #ifdef USE_MAP
    vec2 mapUv = ( mapUvTransform * vec3( uv, 1 ) ).xy;
    vec4 sampledDiffuseColor = texture2D( map, mapUv );
    #ifdef DECODE_VIDEO_TEXTURE
      sampledDiffuseColor = vec4( mix( pow( sampledDiffuseColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), sampledDiffuseColor.rgb * 0.0773993808, vec3( lessThanEqual( sampledDiffuseColor.rgb, vec3( 0.04045 ) ) ) ), sampledDiffuseColor.w );
    #endif
    diffuseColor *= sampledDiffuseColor;
  #endif

  // #include <color_fragment>
  #if ( defined( USE_COLOR ) && !defined( IGNORE_VERTEX_COLOR ) )
    diffuseColor.rgb *= vColor;
  #endif

  // #include <alphamap_fragment>

  #include <alphatest_fragment>

  // #include <specularmap_fragment>

  // #include <normal_fragment_begin>
  float faceDirection = gl_FrontFacing ? 1.0 : -1.0;

  #ifdef FLAT_SHADED

    vec3 fdx = dFdx( vViewPosition );
    vec3 fdy = dFdy( vViewPosition );
    vec3 normal = normalize( cross( fdx, fdy ) );

  #else

    vec3 normal = normalize( vNormal );

    #ifdef DOUBLE_SIDED

      normal *= faceDirection;

    #endif

  #endif

  #ifdef USE_NORMALMAP

    vec2 normalMapUv = ( normalMapUvTransform * vec3( uv, 1 ) ).xy;

  #endif

  #ifdef USE_NORMALMAP_TANGENTSPACE

    #ifdef USE_TANGENT

      mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );

    #else

      mat3 tbn = getTangentFrame( - vViewPosition, normal, normalMapUv );

    #endif

    #if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )

      tbn[0] *= faceDirection;
      tbn[1] *= faceDirection;

    #endif

  #endif

  #ifdef USE_CLEARCOAT_NORMALMAP

    #ifdef USE_TANGENT

      mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );

    #else

      mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );

    #endif

    #if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )

      tbn2[0] *= faceDirection;
      tbn2[1] *= faceDirection;

    #endif

  #endif

  // non perturbed normal for clearcoat among others

  vec3 nonPerturbedNormal = normal;

  #ifdef OUTLINE
    normal *= -1.0;
  #endif

  // #include <normal_fragment_maps>

  // COMPAT: pre-r151
  // USE_NORMALMAP_OBJECTSPACE used to be OBJECTSPACE_NORMALMAP in pre-r151
  #if defined( USE_NORMALMAP_OBJECTSPACE ) || defined( OBJECTSPACE_NORMALMAP )

    normal = texture2D( normalMap, normalMapUv ).xyz * 2.0 - 1.0; // overrides both flatShading and attribute normals

    #ifdef FLIP_SIDED

      normal = - normal;

    #endif

    #ifdef DOUBLE_SIDED

      normal = normal * faceDirection;

    #endif

    normal = normalize( normalMatrix * normal );

  // COMPAT: pre-r151
  // USE_NORMALMAP_TANGENTSPACE used to be TANGENTSPACE_NORMALMAP in pre-r151
  #elif defined( USE_NORMALMAP_TANGENTSPACE ) || defined( TANGENTSPACE_NORMALMAP )

    vec3 mapN = texture2D( normalMap, normalMapUv ).xyz * 2.0 - 1.0;
    mapN.xy *= normalScale;

    // COMPAT: pre-r151
    #if THREE_VRM_THREE_REVISION >= 151 || defined( USE_TANGENT )

      normal = normalize( tbn * mapN );

    #else

      normal = perturbNormal2Arb( uv, -vViewPosition, normal, mapN, faceDirection );

    #endif

  #endif

  // #include <emissivemap_fragment>
  #ifdef USE_EMISSIVEMAP
    vec2 emissiveMapUv = ( emissiveMapUvTransform * vec3( uv, 1 ) ).xy;
    totalEmissiveRadiance *= texture2D( emissiveMap, emissiveMapUv ).rgb;
  #endif

  #ifdef DEBUG_NORMAL
    gl_FragColor = vec4( 0.5 + 0.5 * normal, 1.0 );
    return;
  #endif

  // -- MToon: lighting --------------------------------------------------------
  // accumulation
  // #include <lights_phong_fragment>
  MToonMaterial material;

  material.diffuseColor = diffuseColor.rgb;

  material.shadeColor = shadeColorFactor;
  #ifdef USE_SHADEMULTIPLYTEXTURE
    vec2 shadeMultiplyTextureUv = ( shadeMultiplyTextureUvTransform * vec3( uv, 1 ) ).xy;
    material.shadeColor *= texture2D( shadeMultiplyTexture, shadeMultiplyTextureUv ).rgb;
  #endif

  #if ( defined( USE_COLOR ) && !defined( IGNORE_VERTEX_COLOR ) )
    material.shadeColor.rgb *= vColor;
  #endif

  material.shadingShift = shadingShiftFactor;
  #ifdef USE_SHADINGSHIFTTEXTURE
    vec2 shadingShiftTextureUv = ( shadingShiftTextureUvTransform * vec3( uv, 1 ) ).xy;
    material.shadingShift += texture2D( shadingShiftTexture, shadingShiftTextureUv ).r * shadingShiftTextureScale;
  #endif

  // #include <lights_fragment_begin>

  // MToon Specific changes:
  // Since we want to take shadows into account of shading instead of irradiance,
  // we had to modify the codes that multiplies the results of shadowmap into color of direct lights.

  // COMPAT: pre-r156 uses a struct GeometricContext
  #if THREE_VRM_THREE_REVISION >= 157
    vec3 geometryPosition = - vViewPosition;
    vec3 geometryNormal = normal;
    vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );

    vec3 geometryClearcoatNormal;

    #ifdef USE_CLEARCOAT

      geometryClearcoatNormal = clearcoatNormal;

    #endif
  #else
    GeometricContext geometry;

    geometry.position = - vViewPosition;
    geometry.normal = normal;
    geometry.viewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );

    #ifdef USE_CLEARCOAT

      geometry.clearcoatNormal = clearcoatNormal;

    #endif
  #endif

  IncidentLight directLight;

  // since these variables will be used in unrolled loop, we have to define in prior
  float shadow;

  #if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )

    PointLight pointLight;
    #if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
    PointLightShadow pointLightShadow;
    #endif

    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {

      pointLight = pointLights[ i ];

      // COMPAT: pre-r156 uses a struct GeometricContext
      #if THREE_VRM_THREE_REVISION >= 157
        getPointLightInfo( pointLight, geometryPosition, directLight );
      #else
        getPointLightInfo( pointLight, geometry, directLight );
      #endif

      shadow = 1.0;
      #if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
      pointLightShadow = pointLightShadows[ i ];
      // COMPAT: pre-r166
      // r166 introduced shadowIntensity
      #if THREE_VRM_THREE_REVISION >= 166
        shadow = all( bvec2( directLight.visible, receiveShadow ) ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
      #else
        shadow = all( bvec2( directLight.visible, receiveShadow ) ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
      #endif
      #endif

      // COMPAT: pre-r156 uses a struct GeometricContext
      #if THREE_VRM_THREE_REVISION >= 157
        RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, shadow, reflectedLight );
      #else
        RE_Direct( directLight, geometry, material, shadow, reflectedLight );
      #endif

    }
    #pragma unroll_loop_end

  #endif

  #if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )

    SpotLight spotLight;
    // COMPAT: pre-r144 uses NUM_SPOT_LIGHT_SHADOWS, r144+ uses NUM_SPOT_LIGHT_COORDS
    #if THREE_VRM_THREE_REVISION >= 144
      #if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_COORDS > 0
      SpotLightShadow spotLightShadow;
      #endif
    #elif defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
    SpotLightShadow spotLightShadow;
    #endif

    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {

      spotLight = spotLights[ i ];

      // COMPAT: pre-r156 uses a struct GeometricContext
      #if THREE_VRM_THREE_REVISION >= 157
        getSpotLightInfo( spotLight, geometryPosition, directLight );
      #else
        getSpotLightInfo( spotLight, geometry, directLight );
      #endif

      shadow = 1.0;
      // COMPAT: pre-r144 uses NUM_SPOT_LIGHT_SHADOWS and vSpotShadowCoord, r144+ uses NUM_SPOT_LIGHT_COORDS and vSpotLightCoord
      // COMPAT: pre-r166 does not have shadowIntensity, r166+ has shadowIntensity
      #if THREE_VRM_THREE_REVISION >= 166
        #if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_COORDS )
        spotLightShadow = spotLightShadows[ i ];
        shadow = all( bvec2( directLight.visible, receiveShadow ) ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
        #endif
      #elif THREE_VRM_THREE_REVISION >= 144
        #if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_COORDS )
        spotLightShadow = spotLightShadows[ i ];
        shadow = all( bvec2( directLight.visible, receiveShadow ) ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
        #endif
      #elif defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
      spotLightShadow = spotLightShadows[ i ];
      shadow = all( bvec2( directLight.visible, receiveShadow ) ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotShadowCoord[ i ] ) : 1.0;
      #endif

      // COMPAT: pre-r156 uses a struct GeometricContext
      #if THREE_VRM_THREE_REVISION >= 157
        RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, shadow, reflectedLight );
      #else
        RE_Direct( directLight, geometry, material, shadow, reflectedLight );
      #endif

    }
    #pragma unroll_loop_end

  #endif

  #if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )

    DirectionalLight directionalLight;
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    DirectionalLightShadow directionalLightShadow;
    #endif

    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {

      directionalLight = directionalLights[ i ];

      // COMPAT: pre-r156 uses a struct GeometricContext
      #if THREE_VRM_THREE_REVISION >= 157
        getDirectionalLightInfo( directionalLight, directLight );
      #else
        getDirectionalLightInfo( directionalLight, geometry, directLight );
      #endif

      shadow = 1.0;
      #if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
      directionalLightShadow = directionalLightShadows[ i ];
      // COMPAT: pre-r166
      // r166 introduced shadowIntensity
      #if THREE_VRM_THREE_REVISION >= 166
        shadow = all( bvec2( directLight.visible, receiveShadow ) ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
      #else
        shadow = all( bvec2( directLight.visible, receiveShadow ) ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
      #endif
      #endif

      // COMPAT: pre-r156 uses a struct GeometricContext
      #if THREE_VRM_THREE_REVISION >= 157
        RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, shadow, reflectedLight );
      #else
        RE_Direct( directLight, geometry, material, shadow, reflectedLight );
      #endif

    }
    #pragma unroll_loop_end

  #endif

  // #if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )

  //   RectAreaLight rectAreaLight;

  //   #pragma unroll_loop_start
  //   for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {

  //     rectAreaLight = rectAreaLights[ i ];
  //     RE_Direct_RectArea( rectAreaLight, geometry, material, reflectedLight );

  //   }
  //   #pragma unroll_loop_end

  // #endif

  #if defined( RE_IndirectDiffuse )

    vec3 iblIrradiance = vec3( 0.0 );

    vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );

    // COMPAT: pre-r156 uses a struct GeometricContext
    // COMPAT: pre-r156 doesn't have a define USE_LIGHT_PROBES
    #if THREE_VRM_THREE_REVISION >= 157
      #if defined( USE_LIGHT_PROBES )
        irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
      #endif
    #else
      irradiance += getLightProbeIrradiance( lightProbe, geometry.normal );
    #endif

    #if ( NUM_HEMI_LIGHTS > 0 )

      #pragma unroll_loop_start
      for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {

        // COMPAT: pre-r156 uses a struct GeometricContext
        #if THREE_VRM_THREE_REVISION >= 157
          irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
        #else
          irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometry.normal );
        #endif

      }
      #pragma unroll_loop_end

    #endif

  #endif

  // #if defined( RE_IndirectSpecular )

  //   vec3 radiance = vec3( 0.0 );
  //   vec3 clearcoatRadiance = vec3( 0.0 );

  // #endif

  #include <lights_fragment_maps>
  #include <lights_fragment_end>

  // modulation
  #include <aomap_fragment>

  vec3 col = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;

  #ifdef DEBUG_LITSHADERATE
    gl_FragColor = vec4( col, diffuseColor.a );
    postCorrection();
    return;
  #endif

  // -- MToon: rim lighting -----------------------------------------
  vec3 viewDir = normalize( vViewPosition );

  #ifndef PHYSICALLY_CORRECT_LIGHTS
    reflectedLight.directSpecular /= PI;
  #endif
  vec3 rimMix = mix( vec3( 1.0 ), reflectedLight.directSpecular, rimLightingMixFactor );

  vec3 rim = parametricRimColorFactor * pow( saturate( 1.0 - dot( viewDir, normal ) + parametricRimLiftFactor ), parametricRimFresnelPowerFactor );

  #ifdef USE_MATCAPTEXTURE
    {
      vec3 x = normalize( vec3( viewDir.z, 0.0, -viewDir.x ) );
      vec3 y = cross( viewDir, x ); // guaranteed to be normalized
      vec2 sphereUv = 0.5 + 0.5 * vec2( dot( x, normal ), -dot( y, normal ) );
      sphereUv = ( matcapTextureUvTransform * vec3( sphereUv, 1 ) ).xy;
      vec3 matcap = texture2D( matcapTexture, sphereUv ).rgb;
      rim += matcapFactor * matcap;
    }
  #endif

  #ifdef USE_RIMMULTIPLYTEXTURE
    vec2 rimMultiplyTextureUv = ( rimMultiplyTextureUvTransform * vec3( uv, 1 ) ).xy;
    rim *= texture2D( rimMultiplyTexture, rimMultiplyTextureUv ).rgb;
  #endif

  col += rimMix * rim;

  // -- MToon: Emission --------------------------------------------------------
  col += totalEmissiveRadiance;

  // #include <envmap_fragment>

  // -- Almost done! -----------------------------------------------------------
  #if defined( OUTLINE )
    col = outlineColorFactor.rgb * mix( vec3( 1.0 ), col, outlineLightingMixFactor );
  #endif

  #ifdef OPAQUE
    diffuseColor.a = 1.0;
  #endif

  gl_FragColor = vec4( col, diffuseColor.a );
  postCorrection();
}
`,_a={None:"none",Normal:"normal",LitShadeRate:"litShadeRate",UV:"uv"},mn={None:"none",WorldCoordinates:"worldCoordinates",ScreenCoordinates:"screenCoordinates"},xa={3e3:"",3001:"srgb"};function Qr(e){return parseInt(Gn.REVISION,10)>=152?e.colorSpace:xa[e.encoding]}var hi=class extends re.ShaderMaterial{constructor(e={}){var t;super({vertexShader:va,fragmentShader:Ma}),this.uvAnimationScrollXSpeedFactor=0,this.uvAnimationScrollYSpeedFactor=0,this.uvAnimationRotationSpeedFactor=0,this.fog=!0,this.normalMapType=re.TangentSpaceNormalMap,this._ignoreVertexColor=!0,this._v0CompatShade=!1,this._debugMode=_a.None,this._outlineWidthMode=mn.None,this._isOutline=!1,e.transparentWithZWrite&&(e.depthWrite=!0),delete e.transparentWithZWrite,e.fog=!0,e.lights=!0,e.clipping=!0,this.uniforms=re.UniformsUtils.merge([re.UniformsLib.common,re.UniformsLib.normalmap,re.UniformsLib.emissivemap,re.UniformsLib.fog,re.UniformsLib.lights,{litFactor:{value:new re.Color(1,1,1)},mapUvTransform:{value:new re.Matrix3},colorAlpha:{value:1},normalMapUvTransform:{value:new re.Matrix3},shadeColorFactor:{value:new re.Color(0,0,0)},shadeMultiplyTexture:{value:null},shadeMultiplyTextureUvTransform:{value:new re.Matrix3},shadingShiftFactor:{value:0},shadingShiftTexture:{value:null},shadingShiftTextureUvTransform:{value:new re.Matrix3},shadingShiftTextureScale:{value:1},shadingToonyFactor:{value:.9},giEqualizationFactor:{value:.9},matcapFactor:{value:new re.Color(1,1,1)},matcapTexture:{value:null},matcapTextureUvTransform:{value:new re.Matrix3},parametricRimColorFactor:{value:new re.Color(0,0,0)},rimMultiplyTexture:{value:null},rimMultiplyTextureUvTransform:{value:new re.Matrix3},rimLightingMixFactor:{value:1},parametricRimFresnelPowerFactor:{value:5},parametricRimLiftFactor:{value:0},emissive:{value:new re.Color(0,0,0)},emissiveIntensity:{value:1},emissiveMapUvTransform:{value:new re.Matrix3},outlineWidthMultiplyTexture:{value:null},outlineWidthMultiplyTextureUvTransform:{value:new re.Matrix3},outlineWidthFactor:{value:0},outlineColorFactor:{value:new re.Color(0,0,0)},outlineLightingMixFactor:{value:1},uvAnimationMaskTexture:{value:null},uvAnimationMaskTextureUvTransform:{value:new re.Matrix3},uvAnimationScrollXOffset:{value:0},uvAnimationScrollYOffset:{value:0},uvAnimationRotationPhase:{value:0}},(t=e.uniforms)!=null?t:{}]),this.setValues(e),this._uploadUniformsWorkaround(),this.customProgramCacheKey=()=>[...Object.entries(this._generateDefines()).map(([r,i])=>`${r}:${i}`),this.matcapTexture?`matcapTextureColorSpace:${Qr(this.matcapTexture)}`:"",this.shadeMultiplyTexture?`shadeMultiplyTextureColorSpace:${Qr(this.shadeMultiplyTexture)}`:"",this.rimMultiplyTexture?`rimMultiplyTextureColorSpace:${Qr(this.rimMultiplyTexture)}`:""].join(","),this.onBeforeCompile=r=>{let i=parseInt(re.REVISION,10),n=Object.entries(pn(pn({},this._generateDefines()),this.defines)).filter(([o,s])=>!!s).map(([o,s])=>`#define ${o} ${s}`).join(`
`)+`
`;r.vertexShader=n+r.vertexShader,r.fragmentShader=n+r.fragmentShader,i<154&&(r.fragmentShader=r.fragmentShader.replace("#include <colorspace_fragment>","#include <encodings_fragment>"))}}get color(){return this.uniforms.litFactor.value}set color(e){this.uniforms.litFactor.value=e}get map(){return this.uniforms.map.value}set map(e){this.uniforms.map.value=e}get normalMap(){return this.uniforms.normalMap.value}set normalMap(e){this.uniforms.normalMap.value=e}get normalScale(){return this.uniforms.normalScale.value}set normalScale(e){this.uniforms.normalScale.value=e}get emissive(){return this.uniforms.emissive.value}set emissive(e){this.uniforms.emissive.value=e}get emissiveIntensity(){return this.uniforms.emissiveIntensity.value}set emissiveIntensity(e){this.uniforms.emissiveIntensity.value=e}get emissiveMap(){return this.uniforms.emissiveMap.value}set emissiveMap(e){this.uniforms.emissiveMap.value=e}get shadeColorFactor(){return this.uniforms.shadeColorFactor.value}set shadeColorFactor(e){this.uniforms.shadeColorFactor.value=e}get shadeMultiplyTexture(){return this.uniforms.shadeMultiplyTexture.value}set shadeMultiplyTexture(e){this.uniforms.shadeMultiplyTexture.value=e}get shadingShiftFactor(){return this.uniforms.shadingShiftFactor.value}set shadingShiftFactor(e){this.uniforms.shadingShiftFactor.value=e}get shadingShiftTexture(){return this.uniforms.shadingShiftTexture.value}set shadingShiftTexture(e){this.uniforms.shadingShiftTexture.value=e}get shadingShiftTextureScale(){return this.uniforms.shadingShiftTextureScale.value}set shadingShiftTextureScale(e){this.uniforms.shadingShiftTextureScale.value=e}get shadingToonyFactor(){return this.uniforms.shadingToonyFactor.value}set shadingToonyFactor(e){this.uniforms.shadingToonyFactor.value=e}get giEqualizationFactor(){return this.uniforms.giEqualizationFactor.value}set giEqualizationFactor(e){this.uniforms.giEqualizationFactor.value=e}get matcapFactor(){return this.uniforms.matcapFactor.value}set matcapFactor(e){this.uniforms.matcapFactor.value=e}get matcapTexture(){return this.uniforms.matcapTexture.value}set matcapTexture(e){this.uniforms.matcapTexture.value=e}get parametricRimColorFactor(){return this.uniforms.parametricRimColorFactor.value}set parametricRimColorFactor(e){this.uniforms.parametricRimColorFactor.value=e}get rimMultiplyTexture(){return this.uniforms.rimMultiplyTexture.value}set rimMultiplyTexture(e){this.uniforms.rimMultiplyTexture.value=e}get rimLightingMixFactor(){return this.uniforms.rimLightingMixFactor.value}set rimLightingMixFactor(e){this.uniforms.rimLightingMixFactor.value=e}get parametricRimFresnelPowerFactor(){return this.uniforms.parametricRimFresnelPowerFactor.value}set parametricRimFresnelPowerFactor(e){this.uniforms.parametricRimFresnelPowerFactor.value=e}get parametricRimLiftFactor(){return this.uniforms.parametricRimLiftFactor.value}set parametricRimLiftFactor(e){this.uniforms.parametricRimLiftFactor.value=e}get outlineWidthMultiplyTexture(){return this.uniforms.outlineWidthMultiplyTexture.value}set outlineWidthMultiplyTexture(e){this.uniforms.outlineWidthMultiplyTexture.value=e}get outlineWidthFactor(){return this.uniforms.outlineWidthFactor.value}set outlineWidthFactor(e){this.uniforms.outlineWidthFactor.value=e}get outlineColorFactor(){return this.uniforms.outlineColorFactor.value}set outlineColorFactor(e){this.uniforms.outlineColorFactor.value=e}get outlineLightingMixFactor(){return this.uniforms.outlineLightingMixFactor.value}set outlineLightingMixFactor(e){this.uniforms.outlineLightingMixFactor.value=e}get uvAnimationMaskTexture(){return this.uniforms.uvAnimationMaskTexture.value}set uvAnimationMaskTexture(e){this.uniforms.uvAnimationMaskTexture.value=e}get uvAnimationScrollXOffset(){return this.uniforms.uvAnimationScrollXOffset.value}set uvAnimationScrollXOffset(e){this.uniforms.uvAnimationScrollXOffset.value=e}get uvAnimationScrollYOffset(){return this.uniforms.uvAnimationScrollYOffset.value}set uvAnimationScrollYOffset(e){this.uniforms.uvAnimationScrollYOffset.value=e}get uvAnimationRotationPhase(){return this.uniforms.uvAnimationRotationPhase.value}set uvAnimationRotationPhase(e){this.uniforms.uvAnimationRotationPhase.value=e}get ignoreVertexColor(){return this._ignoreVertexColor}set ignoreVertexColor(e){this._ignoreVertexColor=e,this.needsUpdate=!0}get v0CompatShade(){return this._v0CompatShade}set v0CompatShade(e){this._v0CompatShade=e,this.needsUpdate=!0}get debugMode(){return this._debugMode}set debugMode(e){this._debugMode=e,this.needsUpdate=!0}get outlineWidthMode(){return this._outlineWidthMode}set outlineWidthMode(e){this._outlineWidthMode=e,this.needsUpdate=!0}get isOutline(){return this._isOutline}set isOutline(e){this._isOutline=e,this.needsUpdate=!0}get isMToonMaterial(){return!0}update(e){this._uploadUniformsWorkaround(),this._updateUVAnimation(e)}copy(e){return super.copy(e),this.map=e.map,this.normalMap=e.normalMap,this.emissiveMap=e.emissiveMap,this.shadeMultiplyTexture=e.shadeMultiplyTexture,this.shadingShiftTexture=e.shadingShiftTexture,this.matcapTexture=e.matcapTexture,this.rimMultiplyTexture=e.rimMultiplyTexture,this.outlineWidthMultiplyTexture=e.outlineWidthMultiplyTexture,this.uvAnimationMaskTexture=e.uvAnimationMaskTexture,this.normalMapType=e.normalMapType,this.uvAnimationScrollXSpeedFactor=e.uvAnimationScrollXSpeedFactor,this.uvAnimationScrollYSpeedFactor=e.uvAnimationScrollYSpeedFactor,this.uvAnimationRotationSpeedFactor=e.uvAnimationRotationSpeedFactor,this.ignoreVertexColor=e.ignoreVertexColor,this.v0CompatShade=e.v0CompatShade,this.debugMode=e.debugMode,this.outlineWidthMode=e.outlineWidthMode,this.isOutline=e.isOutline,this.needsUpdate=!0,this}_updateUVAnimation(e){this.uniforms.uvAnimationScrollXOffset.value+=e*this.uvAnimationScrollXSpeedFactor,this.uniforms.uvAnimationScrollYOffset.value+=e*this.uvAnimationScrollYSpeedFactor,this.uniforms.uvAnimationRotationPhase.value+=e*this.uvAnimationRotationSpeedFactor,this.uniforms.alphaTest.value=this.alphaTest,this.uniformsNeedUpdate=!0}_uploadUniformsWorkaround(){this.uniforms.opacity.value=this.opacity,this._updateTextureMatrix(this.uniforms.map,this.uniforms.mapUvTransform),this._updateTextureMatrix(this.uniforms.normalMap,this.uniforms.normalMapUvTransform),this._updateTextureMatrix(this.uniforms.emissiveMap,this.uniforms.emissiveMapUvTransform),this._updateTextureMatrix(this.uniforms.shadeMultiplyTexture,this.uniforms.shadeMultiplyTextureUvTransform),this._updateTextureMatrix(this.uniforms.shadingShiftTexture,this.uniforms.shadingShiftTextureUvTransform),this._updateTextureMatrix(this.uniforms.matcapTexture,this.uniforms.matcapTextureUvTransform),this._updateTextureMatrix(this.uniforms.rimMultiplyTexture,this.uniforms.rimMultiplyTextureUvTransform),this._updateTextureMatrix(this.uniforms.outlineWidthMultiplyTexture,this.uniforms.outlineWidthMultiplyTextureUvTransform),this._updateTextureMatrix(this.uniforms.uvAnimationMaskTexture,this.uniforms.uvAnimationMaskTextureUvTransform),this.uniformsNeedUpdate=!0}_generateDefines(){let e=parseInt(re.REVISION,10),t=this.outlineWidthMultiplyTexture!==null,r=this.map!==null||this.normalMap!==null||this.emissiveMap!==null||this.shadeMultiplyTexture!==null||this.shadingShiftTexture!==null||this.rimMultiplyTexture!==null||this.uvAnimationMaskTexture!==null;return{THREE_VRM_THREE_REVISION:e,OUTLINE:this._isOutline,MTOON_USE_UV:t||r,MTOON_UVS_VERTEX_ONLY:t&&!r,V0_COMPAT_SHADE:this._v0CompatShade,USE_SHADEMULTIPLYTEXTURE:this.shadeMultiplyTexture!==null,USE_SHADINGSHIFTTEXTURE:this.shadingShiftTexture!==null,USE_MATCAPTEXTURE:this.matcapTexture!==null,USE_RIMMULTIPLYTEXTURE:this.rimMultiplyTexture!==null,USE_OUTLINEWIDTHMULTIPLYTEXTURE:this._isOutline&&this.outlineWidthMultiplyTexture!==null,USE_UVANIMATIONMASKTEXTURE:this.uvAnimationMaskTexture!==null,IGNORE_VERTEX_COLOR:this._ignoreVertexColor===!0,DEBUG_NORMAL:this._debugMode==="normal",DEBUG_LITSHADERATE:this._debugMode==="litShadeRate",DEBUG_UV:this._debugMode==="uv",OUTLINE_WIDTH_SCREEN:this._isOutline&&this._outlineWidthMode===mn.ScreenCoordinates}}_updateTextureMatrix(e,t){e.value&&(e.value.matrixAutoUpdate&&e.value.updateMatrix(),t.value.copy(e.value.matrix))}},ya=new Set(["1.0","1.0-beta"]),Yn=class yr{get name(){return yr.EXTENSION_NAME}constructor(t,r={}){var i,n,o,s;this.parser=t,this.materialType=(i=r.materialType)!=null?i:hi,this.renderOrderOffset=(n=r.renderOrderOffset)!=null?n:0,this.v0CompatShade=(o=r.v0CompatShade)!=null?o:!1,this.debugMode=(s=r.debugMode)!=null?s:"none",this._mToonMaterialSet=new Set}beforeRoot(){return St(this,null,function*(){this._removeUnlitExtensionIfMToonExists()})}afterRoot(t){return St(this,null,function*(){t.userData.vrmMToonMaterials=Array.from(this._mToonMaterialSet)})}getMaterialType(t){return this._getMToonExtension(t)?this.materialType:null}extendMaterialParams(t,r){let i=this._getMToonExtension(t);return i?this._extendMaterialParams(i,r):null}loadMesh(t){return St(this,null,function*(){var r;let i=this.parser,n=(r=i.json.meshes)==null?void 0:r[t];if(n==null)throw new Error(`MToonMaterialLoaderPlugin: Attempt to use meshes[${t}] of glTF but the mesh doesn't exist`);let o=n.primitives,s=yield i.loadMesh(t);if(o.length===1){let l=s,a=o[0].material;a!=null&&this._setupPrimitive(l,a)}else{let l=s;for(let a=0;a<o.length;a++){let u=l.children[a],m=o[a].material;m!=null&&this._setupPrimitive(u,m)}}return s})}_removeUnlitExtensionIfMToonExists(){let t=this.parser.json.materials;t?.map((r,i)=>{var n;this._getMToonExtension(i)&&(n=r.extensions)!=null&&n.KHR_materials_unlit&&delete r.extensions.KHR_materials_unlit})}_getMToonExtension(t){var r,i;let n=(r=this.parser.json.materials)==null?void 0:r[t];if(n==null){console.warn(`MToonMaterialLoaderPlugin: Attempt to use materials[${t}] of glTF but the material doesn't exist`);return}let o=(i=n.extensions)==null?void 0:i[yr.EXTENSION_NAME];if(o==null)return;let s=o.specVersion;if(!ya.has(s)){console.warn(`MToonMaterialLoaderPlugin: Unknown ${yr.EXTENSION_NAME} specVersion "${s}"`);return}return o}_extendMaterialParams(t,r){return St(this,null,function*(){var i;delete r.metalness,delete r.roughness;let n=new ga(this.parser,r);n.assignPrimitive("transparentWithZWrite",t.transparentWithZWrite),n.assignColor("shadeColorFactor",t.shadeColorFactor),n.assignTexture("shadeMultiplyTexture",t.shadeMultiplyTexture,!0),n.assignPrimitive("shadingShiftFactor",t.shadingShiftFactor),n.assignTexture("shadingShiftTexture",t.shadingShiftTexture,!0),n.assignPrimitive("shadingShiftTextureScale",(i=t.shadingShiftTexture)==null?void 0:i.scale),n.assignPrimitive("shadingToonyFactor",t.shadingToonyFactor),n.assignPrimitive("giEqualizationFactor",t.giEqualizationFactor),n.assignColor("matcapFactor",t.matcapFactor),n.assignTexture("matcapTexture",t.matcapTexture,!0),n.assignColor("parametricRimColorFactor",t.parametricRimColorFactor),n.assignTexture("rimMultiplyTexture",t.rimMultiplyTexture,!0),n.assignPrimitive("rimLightingMixFactor",t.rimLightingMixFactor),n.assignPrimitive("parametricRimFresnelPowerFactor",t.parametricRimFresnelPowerFactor),n.assignPrimitive("parametricRimLiftFactor",t.parametricRimLiftFactor),n.assignPrimitive("outlineWidthMode",t.outlineWidthMode),n.assignPrimitive("outlineWidthFactor",t.outlineWidthFactor),n.assignTexture("outlineWidthMultiplyTexture",t.outlineWidthMultiplyTexture,!1),n.assignColor("outlineColorFactor",t.outlineColorFactor),n.assignPrimitive("outlineLightingMixFactor",t.outlineLightingMixFactor),n.assignTexture("uvAnimationMaskTexture",t.uvAnimationMaskTexture,!1),n.assignPrimitive("uvAnimationScrollXSpeedFactor",t.uvAnimationScrollXSpeedFactor),n.assignPrimitive("uvAnimationScrollYSpeedFactor",t.uvAnimationScrollYSpeedFactor),n.assignPrimitive("uvAnimationRotationSpeedFactor",t.uvAnimationRotationSpeedFactor),n.assignPrimitive("v0CompatShade",this.v0CompatShade),n.assignPrimitive("debugMode",this.debugMode),yield n.pending})}_setupPrimitive(t,r){let i=this._getMToonExtension(r);if(i){let n=this._parseRenderOrder(i);t.renderOrder=n+this.renderOrderOffset,this._generateOutline(t),this._addToMaterialSet(t);return}}_shouldGenerateOutline(t){return typeof t.outlineWidthMode=="string"&&t.outlineWidthMode!=="none"&&typeof t.outlineWidthFactor=="number"&&t.outlineWidthFactor>0}_generateOutline(t){let r=t.material;if(!(r instanceof Sr.Material)||!this._shouldGenerateOutline(r))return;t.material=[r];let i=r.clone();i.name+=" (Outline)",i.isOutline=!0,i.side=Sr.BackSide,t.material.push(i);let n=t.geometry,o=n.index?n.index.count:n.attributes.position.count/3;n.addGroup(0,o,0),n.addGroup(0,o,1)}_addToMaterialSet(t){let r=t.material,i=new Set;Array.isArray(r)?r.forEach(n=>i.add(n)):i.add(r);for(let n of i)this._mToonMaterialSet.add(n)}_parseRenderOrder(t){var r;return(t.transparentWithZWrite?0:19)+((r=t.renderQueueOffsetNumber)!=null?r:0)}};Yn.EXTENSION_NAME="VRMC_materials_mtoon";var wa=Yn,Ra=(e,t,r)=>new Promise((i,n)=>{var o=a=>{try{l(r.next(a))}catch(u){n(u)}},s=a=>{try{l(r.throw(a))}catch(u){n(u)}},l=a=>a.done?i(a.value):Promise.resolve(a.value).then(o,s);l((r=r.apply(e,t)).next())}),jn=class oi{get name(){return oi.EXTENSION_NAME}constructor(t){this.parser=t}extendMaterialParams(t,r){return Ra(this,null,function*(){let i=this._getHDREmissiveMultiplierExtension(t);if(i==null)return;console.warn("VRMMaterialsHDREmissiveMultiplierLoaderPlugin: `VRMC_materials_hdr_emissiveMultiplier` is archived. Use `KHR_materials_emissive_strength` instead.");let n=i.emissiveMultiplier;r.emissiveIntensity=n})}_getHDREmissiveMultiplierExtension(t){var r,i;let n=(r=this.parser.json.materials)==null?void 0:r[t];if(n==null){console.warn(`VRMMaterialsHDREmissiveMultiplierLoaderPlugin: Attempt to use materials[${t}] of glTF but the material doesn't exist`);return}let o=(i=n.extensions)==null?void 0:i[oi.EXTENSION_NAME];if(o!=null)return o}};jn.EXTENSION_NAME="VRMC_materials_hdr_emissiveMultiplier";var Ta=jn,Ea=Object.defineProperty,Pa=Object.defineProperties,Sa=Object.getOwnPropertyDescriptors,fn=Object.getOwnPropertySymbols,Aa=Object.prototype.hasOwnProperty,ba=Object.prototype.propertyIsEnumerable,gn=(e,t,r)=>t in e?Ea(e,t,{enumerable:!0,configurable:!0,writable:!0,value:r}):e[t]=r,Ke=(e,t)=>{for(var r in t||(t={}))Aa.call(t,r)&&gn(e,r,t[r]);if(fn)for(var r of fn(t))ba.call(t,r)&&gn(e,r,t[r]);return e},vn=(e,t)=>Pa(e,Sa(t)),La=(e,t,r)=>new Promise((i,n)=>{var o=a=>{try{l(r.next(a))}catch(u){n(u)}},s=a=>{try{l(r.throw(a))}catch(u){n(u)}},l=a=>a.done?i(a.value):Promise.resolve(a.value).then(o,s);l((r=r.apply(e,t)).next())});function Dt(e){return Math.pow(e,2.2)}var Ia=class{get name(){return"VRMMaterialsV0CompatPlugin"}constructor(e){var t;this.parser=e,this._renderQueueMapTransparent=new Map,this._renderQueueMapTransparentZWrite=new Map;let r=this.parser.json;r.extensionsUsed=(t=r.extensionsUsed)!=null?t:[],r.extensionsUsed.indexOf("KHR_texture_transform")===-1&&r.extensionsUsed.push("KHR_texture_transform")}beforeRoot(){return La(this,null,function*(){var e;let t=this.parser.json,r=(e=t.extensions)==null?void 0:e.VRM,i=r?.materialProperties;i&&(this._populateRenderQueueMap(i),i.forEach((n,o)=>{var s,l;let a=(s=t.materials)==null?void 0:s[o];if(a==null){console.warn(`VRMMaterialsV0CompatPlugin: Attempt to use materials[${o}] of glTF but the material doesn't exist`);return}if(n.shader==="VRM/MToon"){let u=this._parseV0MToonProperties(n,a);t.materials[o]=u}else if((l=n.shader)!=null&&l.startsWith("VRM/Unlit")){let u=this._parseV0UnlitProperties(n,a);t.materials[o]=u}else n.shader==="VRM_USE_GLTFSHADER"||console.warn(`VRMMaterialsV0CompatPlugin: Unknown shader: ${n.shader}`)}))})}_parseV0MToonProperties(e,t){var r,i,n,o,s,l,a,u,m,c,d,f,p,v,y,S,L,D,B,h,H,W,F,k,O,Me,fe,he,we,de,Re,Te,Se,le,We,ce,Oe,T,ee,X,$,pe,Ce,Ie,Ge,ge,vt,hr,qt,dr,$t,cr,pr,Ye,It;let Ve=(i=(r=e.keywordMap)==null?void 0:r._ALPHABLEND_ON)!=null?i:!1,Nr=((n=e.floatProperties)==null?void 0:n._ZWrite)===1&&Ve,Dr=this._v0ParseRenderQueue(e),Zt=(s=(o=e.keywordMap)==null?void 0:o._ALPHATEST_ON)!=null?s:!1,Mt=Ve?"BLEND":Zt?"MASK":"OPAQUE",Z=Zt?(a=(l=e.floatProperties)==null?void 0:l._Cutoff)!=null?a:.5:void 0,j=((m=(u=e.floatProperties)==null?void 0:u._CullMode)!=null?m:2)===0,je=this._portTextureTransform(e),Qe=((d=(c=e.vectorProperties)==null?void 0:c._Color)!=null?d:[1,1,1,1]).map((Q,z)=>z===3?Q:Dt(Q)),_t=(f=e.textureProperties)==null?void 0:f._MainTex,xt=_t!=null?{index:_t,extensions:Ke({},je)}:void 0,yt=(v=(p=e.floatProperties)==null?void 0:p._BumpScale)!=null?v:1,He=(y=e.textureProperties)==null?void 0:y._BumpMap,Xe=He!=null?{index:He,scale:yt,extensions:Ke({},je)}:void 0,Vt=((L=(S=e.vectorProperties)==null?void 0:S._EmissionColor)!=null?L:[0,0,0,1]).map(Dt),wt=(D=e.textureProperties)==null?void 0:D._EmissionMap,qe=wt!=null?{index:wt,extensions:Ke({},je)}:void 0,Ct=((h=(B=e.vectorProperties)==null?void 0:B._ShadeColor)!=null?h:[.97,.81,.86,1]).map(Dt),Ut=(H=e.textureProperties)==null?void 0:H._ShadeTexture,Br=Ut!=null?{index:Ut,extensions:Ke({},je)}:void 0,Ot=(F=(W=e.floatProperties)==null?void 0:W._ShadeShift)!=null?F:0,lt=(O=(k=e.floatProperties)==null?void 0:k._ShadeToony)!=null?O:.9;lt=Qn.MathUtils.lerp(lt,1,.5+.5*Ot),Ot=-Ot-(1-lt);let Jt=(fe=(Me=e.floatProperties)==null?void 0:Me._IndirectLightIntensity)!=null?fe:.1,Rt=Jt?1-Jt:void 0,Tt=(he=e.textureProperties)==null?void 0:he._SphereAdd,Fr=Tt!=null?[1,1,1]:void 0,Ht=Tt!=null?{index:Tt}:void 0,kr=(de=(we=e.floatProperties)==null?void 0:we._RimLightingMix)!=null?de:0,mr=(Re=e.textureProperties)==null?void 0:Re._RimTexture,g=mr!=null?{index:mr,extensions:Ke({},je)}:void 0,M=((Se=(Te=e.vectorProperties)==null?void 0:Te._RimColor)!=null?Se:[0,0,0,1]).map(Dt),R=(We=(le=e.floatProperties)==null?void 0:le._RimFresnelPower)!=null?We:1,_=(Oe=(ce=e.floatProperties)==null?void 0:ce._RimLift)!=null?Oe:0,w=["none","worldCoordinates","screenCoordinates"][(ee=(T=e.floatProperties)==null?void 0:T._OutlineWidthMode)!=null?ee:0],x=($=(X=e.floatProperties)==null?void 0:X._OutlineWidth)!=null?$:0;x=.01*x;let b=(pe=e.textureProperties)==null?void 0:pe._OutlineWidthTexture,P=b!=null?{index:b,extensions:Ke({},je)}:void 0,C=((Ie=(Ce=e.vectorProperties)==null?void 0:Ce._OutlineColor)!=null?Ie:[0,0,0]).map(Dt),I=((ge=(Ge=e.floatProperties)==null?void 0:Ge._OutlineColorMode)!=null?ge:0)===1?(hr=(vt=e.floatProperties)==null?void 0:vt._OutlineLightingMix)!=null?hr:1:0,E=(qt=e.textureProperties)==null?void 0:qt._UvAnimMaskTexture,A=E!=null?{index:E,extensions:Ke({},je)}:void 0,V=($t=(dr=e.floatProperties)==null?void 0:dr._UvAnimScrollX)!=null?$t:0,N=(pr=(cr=e.floatProperties)==null?void 0:cr._UvAnimScrollY)!=null?pr:0;N!=null&&(N=-N);let G=(It=(Ye=e.floatProperties)==null?void 0:Ye._UvAnimRotation)!=null?It:0,Y={specVersion:"1.0",transparentWithZWrite:Nr,renderQueueOffsetNumber:Dr,shadeColorFactor:Ct,shadeMultiplyTexture:Br,shadingShiftFactor:Ot,shadingToonyFactor:lt,giEqualizationFactor:Rt,matcapFactor:Fr,matcapTexture:Ht,rimLightingMixFactor:kr,rimMultiplyTexture:g,parametricRimColorFactor:M,parametricRimFresnelPowerFactor:R,parametricRimLiftFactor:_,outlineWidthMode:w,outlineWidthFactor:x,outlineWidthMultiplyTexture:P,outlineColorFactor:C,outlineLightingMixFactor:I,uvAnimationMaskTexture:A,uvAnimationScrollXSpeedFactor:V,uvAnimationScrollYSpeedFactor:N,uvAnimationRotationSpeedFactor:G};return vn(Ke({},t),{pbrMetallicRoughness:{baseColorFactor:Qe,baseColorTexture:xt},normalTexture:Xe,emissiveTexture:qe,emissiveFactor:Vt,alphaMode:Mt,alphaCutoff:Z,doubleSided:j,extensions:{VRMC_materials_mtoon:Y}})}_parseV0UnlitProperties(e,t){var r,i,n,o,s;let l=e.shader==="VRM/UnlitTransparentZWrite",a=e.shader==="VRM/UnlitTransparent"||l,u=this._v0ParseRenderQueue(e),m=e.shader==="VRM/UnlitCutout",c=a?"BLEND":m?"MASK":"OPAQUE",d=m?(i=(r=e.floatProperties)==null?void 0:r._Cutoff)!=null?i:.5:void 0,f=this._portTextureTransform(e),p=((o=(n=e.vectorProperties)==null?void 0:n._Color)!=null?o:[1,1,1,1]).map(Dt),v=(s=e.textureProperties)==null?void 0:s._MainTex,y=v!=null?{index:v,extensions:Ke({},f)}:void 0,S={specVersion:"1.0",transparentWithZWrite:l,renderQueueOffsetNumber:u,shadeColorFactor:p,shadeMultiplyTexture:y};return vn(Ke({},t),{pbrMetallicRoughness:{baseColorFactor:p,baseColorTexture:y},alphaMode:c,alphaCutoff:d,extensions:{VRMC_materials_mtoon:S}})}_portTextureTransform(e){var t,r,i,n,o;let s=(t=e.vectorProperties)==null?void 0:t._MainTex;if(s==null)return{};let l=[(r=s?.[0])!=null?r:0,(i=s?.[1])!=null?i:0],a=[(n=s?.[2])!=null?n:1,(o=s?.[3])!=null?o:1];return l[1]=1-a[1]-l[1],{KHR_texture_transform:{offset:l,scale:a}}}_v0ParseRenderQueue(e){var t,r;let i=e.shader==="VRM/UnlitTransparentZWrite",n=((t=e.keywordMap)==null?void 0:t._ALPHABLEND_ON)!=null||e.shader==="VRM/UnlitTransparent"||i,o=((r=e.floatProperties)==null?void 0:r._ZWrite)===1||i,s=0;if(n){let l=e.renderQueue;l!=null&&(o?s=this._renderQueueMapTransparentZWrite.get(l):s=this._renderQueueMapTransparent.get(l))}return s}_populateRenderQueueMap(e){let t=new Set,r=new Set;e.forEach(i=>{var n,o;let s=i.shader==="VRM/UnlitTransparentZWrite",l=((n=i.keywordMap)==null?void 0:n._ALPHABLEND_ON)!=null||i.shader==="VRM/UnlitTransparent"||s,a=((o=i.floatProperties)==null?void 0:o._ZWrite)===1||s;if(l){let u=i.renderQueue;u!=null&&(a?r.add(u):t.add(u))}}),t.size>10&&console.warn(`VRMMaterialsV0CompatPlugin: This VRM uses ${t.size} render queues for Transparent materials while VRM 1.0 only supports up to 10 render queues. The model might not be rendered correctly.`),r.size>10&&console.warn(`VRMMaterialsV0CompatPlugin: This VRM uses ${r.size} render queues for TransparentZWrite materials while VRM 1.0 only supports up to 10 render queues. The model might not be rendered correctly.`),Array.from(t).sort().forEach((i,n)=>{let o=Math.min(Math.max(n-t.size+1,-9),0);this._renderQueueMapTransparent.set(i,o)}),Array.from(r).sort().forEach((i,n)=>{let o=Math.min(Math.max(n,0),9);this._renderQueueMapTransparentZWrite.set(i,o)})}},Mn=(e,t,r)=>new Promise((i,n)=>{var o=a=>{try{l(r.next(a))}catch(u){n(u)}},s=a=>{try{l(r.throw(a))}catch(u){n(u)}},l=a=>a.done?i(a.value):Promise.resolve(a.value).then(o,s);l((r=r.apply(e,t)).next())}),ut=new Ue.Vector3,Xr=class extends Ue.Group{constructor(e){super(),this._attrPosition=new Ue.BufferAttribute(new Float32Array([0,0,0,0,0,0]),3),this._attrPosition.setUsage(Ue.DynamicDrawUsage);let t=new Ue.BufferGeometry;t.setAttribute("position",this._attrPosition);let r=new Ue.LineBasicMaterial({color:16711935,depthTest:!1,depthWrite:!1});this._line=new Ue.Line(t,r),this.add(this._line),this.constraint=e}updateMatrixWorld(e){ut.setFromMatrixPosition(this.constraint.destination.matrixWorld),this._attrPosition.setXYZ(0,ut.x,ut.y,ut.z),this.constraint.source&&ut.setFromMatrixPosition(this.constraint.source.matrixWorld),this._attrPosition.setXYZ(1,ut.x,ut.y,ut.z),this._attrPosition.needsUpdate=!0,super.updateMatrixWorld(e)}};function _n(e,t){return t.set(e.elements[12],e.elements[13],e.elements[14])}var Va=new di.Vector3,Ca=new di.Vector3;function Ua(e,t){return e.decompose(Va,t,Ca),t}function Rr(e){return e.invert?e.invert():e.inverse(),e}var ci=class{constructor(e,t){this.destination=e,this.source=t,this.weight=1}},Oa=new rt.Vector3,Ha=new rt.Vector3,Na=new rt.Vector3,Da=new rt.Quaternion,Ba=new rt.Quaternion,Fa=new rt.Quaternion,ka=class extends ci{get aimAxis(){return this._aimAxis}set aimAxis(e){this._aimAxis=e,this._v3AimAxis.set(e==="PositiveX"?1:e==="NegativeX"?-1:0,e==="PositiveY"?1:e==="NegativeY"?-1:0,e==="PositiveZ"?1:e==="NegativeZ"?-1:0)}get dependencies(){let e=new Set([this.source]);return this.destination.parent&&e.add(this.destination.parent),e}constructor(e,t){super(e,t),this._aimAxis="PositiveX",this._v3AimAxis=new rt.Vector3(1,0,0),this._dstRestQuat=new rt.Quaternion}setInitState(){this._dstRestQuat.copy(this.destination.quaternion)}update(){this.destination.updateWorldMatrix(!0,!1),this.source.updateWorldMatrix(!0,!1);let e=Da.identity(),t=Ba.identity();this.destination.parent&&(Ua(this.destination.parent.matrixWorld,e),Rr(t.copy(e)));let r=Oa.copy(this._v3AimAxis).applyQuaternion(this._dstRestQuat).applyQuaternion(e),i=_n(this.source.matrixWorld,Ha).sub(_n(this.destination.matrixWorld,Na)).normalize(),n=Fa.setFromUnitVectors(r,i).premultiply(t).multiply(e).multiply(this._dstRestQuat);this.destination.quaternion.copy(this._dstRestQuat).slerp(n,this.weight)}};function za(e,t){let r=[e],i=e.parent;for(;i!==null;)r.unshift(i),i=i.parent;r.forEach(n=>{t(n)})}var Wa=class{constructor(){this._constraints=new Set,this._objectConstraintsMap=new Map}get constraints(){return this._constraints}addConstraint(e){this._constraints.add(e);let t=this._objectConstraintsMap.get(e.destination);t==null&&(t=new Set,this._objectConstraintsMap.set(e.destination,t)),t.add(e)}deleteConstraint(e){this._constraints.delete(e),this._objectConstraintsMap.get(e.destination).delete(e)}setInitState(){let e=new Set,t=new Set;for(let r of this._constraints)this._processConstraint(r,e,t,i=>i.setInitState())}update(){let e=new Set,t=new Set;for(let r of this._constraints)this._processConstraint(r,e,t,i=>i.update())}_processConstraint(e,t,r,i){if(r.has(e))return;if(t.has(e))throw new Error("VRMNodeConstraintManager: Circular dependency detected while updating constraints");t.add(e);let n=e.dependencies;for(let o of n)za(o,s=>{let l=this._objectConstraintsMap.get(s);if(l)for(let a of l)this._processConstraint(a,t,r,i)});i(e),r.add(e)}},Ga=new ar.Quaternion,Ya=new ar.Quaternion,ja=class extends ci{get dependencies(){return new Set([this.source])}constructor(e,t){super(e,t),this._dstRestQuat=new ar.Quaternion,this._invSrcRestQuat=new ar.Quaternion}setInitState(){this._dstRestQuat.copy(this.destination.quaternion),Rr(this._invSrcRestQuat.copy(this.source.quaternion))}update(){let e=Ga.copy(this._invSrcRestQuat).multiply(this.source.quaternion),t=Ya.copy(this._dstRestQuat).multiply(e);this.destination.quaternion.copy(this._dstRestQuat).slerp(t,this.weight)}},Qa=new nt.Vector3,Xa=new nt.Quaternion,qa=new nt.Quaternion,$a=class extends ci{get rollAxis(){return this._rollAxis}set rollAxis(e){this._rollAxis=e,this._v3RollAxis.set(e==="X"?1:0,e==="Y"?1:0,e==="Z"?1:0)}get dependencies(){return new Set([this.source])}constructor(e,t){super(e,t),this._rollAxis="X",this._v3RollAxis=new nt.Vector3(1,0,0),this._dstRestQuat=new nt.Quaternion,this._invDstRestQuat=new nt.Quaternion,this._invSrcRestQuatMulDstRestQuat=new nt.Quaternion}setInitState(){this._dstRestQuat.copy(this.destination.quaternion),Rr(this._invDstRestQuat.copy(this._dstRestQuat)),Rr(this._invSrcRestQuatMulDstRestQuat.copy(this.source.quaternion)).multiply(this._dstRestQuat)}update(){let e=Xa.copy(this._invDstRestQuat).multiply(this.source.quaternion).multiply(this._invSrcRestQuatMulDstRestQuat),t=Qa.copy(this._v3RollAxis).applyQuaternion(e),r=qa.setFromUnitVectors(t,this._v3RollAxis).premultiply(this._dstRestQuat).multiply(e);this.destination.quaternion.copy(this._dstRestQuat).slerp(r,this.weight)}},Za=new Set(["1.0","1.0-beta"]),Xn=class nr{get name(){return nr.EXTENSION_NAME}constructor(t,r){this.parser=t,this.helperRoot=r?.helperRoot}afterRoot(t){return Mn(this,null,function*(){t.userData.vrmNodeConstraintManager=yield this._import(t)})}_import(t){return Mn(this,null,function*(){var r;let i=this.parser.json;if(((r=i.extensionsUsed)==null?void 0:r.indexOf(nr.EXTENSION_NAME))===-1)return null;let n=new Wa,o=yield this.parser.getDependencies("node");return o.forEach((s,l)=>{var a;let u=i.nodes[l],m=(a=u?.extensions)==null?void 0:a[nr.EXTENSION_NAME];if(m==null)return;let c=m.specVersion;if(!Za.has(c)){console.warn(`VRMNodeConstraintLoaderPlugin: Unknown ${nr.EXTENSION_NAME} specVersion "${c}"`);return}let d=m.constraint;if(d.roll!=null){let f=this._importRollConstraint(s,o,d.roll);n.addConstraint(f)}else if(d.aim!=null){let f=this._importAimConstraint(s,o,d.aim);n.addConstraint(f)}else if(d.rotation!=null){let f=this._importRotationConstraint(s,o,d.rotation);n.addConstraint(f)}}),t.scene.updateMatrixWorld(),n.setInitState(),n})}_importRollConstraint(t,r,i){let{source:n,rollAxis:o,weight:s}=i,l=r[n],a=new $a(t,l);if(o!=null&&(a.rollAxis=o),s!=null&&(a.weight=s),this.helperRoot){let u=new Xr(a);this.helperRoot.add(u)}return a}_importAimConstraint(t,r,i){let{source:n,aimAxis:o,weight:s}=i,l=r[n],a=new ka(t,l);if(o!=null&&(a.aimAxis=o),s!=null&&(a.weight=s),this.helperRoot){let u=new Xr(a);this.helperRoot.add(u)}return a}_importRotationConstraint(t,r,i){let{source:n,weight:o}=i,s=r[n],l=new ja(t,s);if(o!=null&&(l.weight=o),this.helperRoot){let a=new Xr(l);this.helperRoot.add(a)}return l}};Xn.EXTENSION_NAME="VRMC_node_constraint";var Ja=Xn,Mr=(e,t,r)=>new Promise((i,n)=>{var o=a=>{try{l(r.next(a))}catch(u){n(u)}},s=a=>{try{l(r.throw(a))}catch(u){n(u)}},l=a=>a.done?i(a.value):Promise.resolve(a.value).then(o,s);l((r=r.apply(e,t)).next())}),mi=class{},qr=new sr.Vector3,Bt=new sr.Vector3,lr=class extends mi{get type(){return"capsule"}constructor(e){var t,r,i,n;super(),this.offset=(t=e?.offset)!=null?t:new sr.Vector3(0,0,0),this.tail=(r=e?.tail)!=null?r:new sr.Vector3(0,0,0),this.radius=(i=e?.radius)!=null?i:0,this.inside=(n=e?.inside)!=null?n:!1}calculateCollision(e,t,r,i){qr.setFromMatrixPosition(e),Bt.subVectors(this.tail,this.offset).applyMatrix4(e),Bt.sub(qr);let n=Bt.lengthSq();i.copy(t).sub(qr);let o=Bt.dot(i);o<=0||(n<=o||Bt.multiplyScalar(o/n),i.sub(Bt));let s=i.length(),l=this.inside?this.radius-r-s:s-r-this.radius;return l<0&&(i.multiplyScalar(1/s),this.inside&&i.negate()),l}},$r=new Gt.Vector3,xn=new Gt.Matrix3,Zn=class extends mi{get type(){return"plane"}constructor(e){var t,r;super(),this.offset=(t=e?.offset)!=null?t:new Gt.Vector3(0,0,0),this.normal=(r=e?.normal)!=null?r:new Gt.Vector3(0,0,1)}calculateCollision(e,t,r,i){i.setFromMatrixPosition(e),i.negate().add(t),xn.getNormalMatrix(e),$r.copy(this.normal).applyNormalMatrix(xn).normalize();let n=i.dot($r)-r;return i.copy($r),n}},Ka=new pi.Vector3,Jn=class extends mi{get type(){return"sphere"}constructor(e){var t,r,i;super(),this.offset=(t=e?.offset)!=null?t:new pi.Vector3(0,0,0),this.radius=(r=e?.radius)!=null?r:0,this.inside=(i=e?.inside)!=null?i:!1}calculateCollision(e,t,r,i){i.subVectors(t,Ka.setFromMatrixPosition(e));let n=i.length(),o=this.inside?this.radius-r-n:n-r-this.radius;return o<0&&(i.multiplyScalar(1/n),this.inside&&i.negate()),o}},et=new ot.Vector3,es=class extends ot.BufferGeometry{constructor(e){super(),this.worldScale=1,this._currentRadius=0,this._currentOffset=new ot.Vector3,this._currentTail=new ot.Vector3,this._shape=e,this._attrPos=new ot.BufferAttribute(new Float32Array(396),3),this.setAttribute("position",this._attrPos),this._attrIndex=new ot.BufferAttribute(new Uint16Array(264),1),this.setIndex(this._attrIndex),this._buildIndex(),this.update()}update(){let e=!1,t=this._shape.radius/this.worldScale;this._currentRadius!==t&&(this._currentRadius=t,e=!0),this._currentOffset.equals(this._shape.offset)||(this._currentOffset.copy(this._shape.offset),e=!0);let r=et.copy(this._shape.tail).divideScalar(this.worldScale);this._currentTail.distanceToSquared(r)>1e-10&&(this._currentTail.copy(r),e=!0),e&&this._buildPosition()}_buildPosition(){et.copy(this._currentTail).sub(this._currentOffset);let e=et.length()/this._currentRadius;for(let i=0;i<=16;i++){let n=i/16*Math.PI;this._attrPos.setXYZ(i,-Math.sin(n),-Math.cos(n),0),this._attrPos.setXYZ(17+i,e+Math.sin(n),Math.cos(n),0),this._attrPos.setXYZ(34+i,-Math.sin(n),0,-Math.cos(n)),this._attrPos.setXYZ(51+i,e+Math.sin(n),0,Math.cos(n))}for(let i=0;i<32;i++){let n=i/16*Math.PI;this._attrPos.setXYZ(68+i,0,Math.sin(n),Math.cos(n)),this._attrPos.setXYZ(100+i,e,Math.sin(n),Math.cos(n))}let t=Math.atan2(et.y,Math.sqrt(et.x*et.x+et.z*et.z)),r=-Math.atan2(et.z,et.x);this.rotateZ(t),this.rotateY(r),this.scale(this._currentRadius,this._currentRadius,this._currentRadius),this.translate(this._currentOffset.x,this._currentOffset.y,this._currentOffset.z),this._attrPos.needsUpdate=!0}_buildIndex(){for(let e=0;e<34;e++){let t=(e+1)%34;this._attrIndex.setXY(e*2,e,t),this._attrIndex.setXY(68+e*2,34+e,34+t)}for(let e=0;e<32;e++){let t=(e+1)%32;this._attrIndex.setXY(136+e*2,68+e,68+t),this._attrIndex.setXY(200+e*2,100+e,100+t)}this._attrIndex.needsUpdate=!0}},ts=class extends ct.BufferGeometry{constructor(e){super(),this.worldScale=1,this._currentOffset=new ct.Vector3,this._currentNormal=new ct.Vector3,this._shape=e,this._attrPos=new ct.BufferAttribute(new Float32Array(18),3),this.setAttribute("position",this._attrPos),this._attrIndex=new ct.BufferAttribute(new Uint16Array(10),1),this.setIndex(this._attrIndex),this._buildIndex(),this.update()}update(){let e=!1;this._currentOffset.equals(this._shape.offset)||(this._currentOffset.copy(this._shape.offset),e=!0),this._currentNormal.equals(this._shape.normal)||(this._currentNormal.copy(this._shape.normal),e=!0),e&&this._buildPosition()}_buildPosition(){this._attrPos.setXYZ(0,-.5,-.5,0),this._attrPos.setXYZ(1,.5,-.5,0),this._attrPos.setXYZ(2,.5,.5,0),this._attrPos.setXYZ(3,-.5,.5,0),this._attrPos.setXYZ(4,0,0,0),this._attrPos.setXYZ(5,0,0,.25),this.translate(this._currentOffset.x,this._currentOffset.y,this._currentOffset.z),this.lookAt(this._currentNormal),this._attrPos.needsUpdate=!0}_buildIndex(){this._attrIndex.setXY(0,0,1),this._attrIndex.setXY(2,1,2),this._attrIndex.setXY(4,2,3),this._attrIndex.setXY(6,3,0),this._attrIndex.setXY(8,4,5),this._attrIndex.needsUpdate=!0}},rs=class extends At.BufferGeometry{constructor(e){super(),this.worldScale=1,this._currentRadius=0,this._currentOffset=new At.Vector3,this._shape=e,this._attrPos=new At.BufferAttribute(new Float32Array(288),3),this.setAttribute("position",this._attrPos),this._attrIndex=new At.BufferAttribute(new Uint16Array(192),1),this.setIndex(this._attrIndex),this._buildIndex(),this.update()}update(){let e=!1,t=this._shape.radius/this.worldScale;this._currentRadius!==t&&(this._currentRadius=t,e=!0),this._currentOffset.equals(this._shape.offset)||(this._currentOffset.copy(this._shape.offset),e=!0),e&&this._buildPosition()}_buildPosition(){for(let e=0;e<32;e++){let t=e/16*Math.PI;this._attrPos.setXYZ(e,Math.cos(t),Math.sin(t),0),this._attrPos.setXYZ(32+e,0,Math.cos(t),Math.sin(t)),this._attrPos.setXYZ(64+e,Math.sin(t),0,Math.cos(t))}this.scale(this._currentRadius,this._currentRadius,this._currentRadius),this.translate(this._currentOffset.x,this._currentOffset.y,this._currentOffset.z),this._attrPos.needsUpdate=!0}_buildIndex(){for(let e=0;e<32;e++){let t=(e+1)%32;this._attrIndex.setXY(e*2,e,t),this._attrIndex.setXY(64+e*2,32+e,32+t),this._attrIndex.setXY(128+e*2,64+e,64+t)}this._attrIndex.needsUpdate=!0}},is=new pt.Vector3,Zr=class extends pt.Group{constructor(e){if(super(),this.matrixAutoUpdate=!1,this.collider=e,this.collider.shape instanceof Jn)this._geometry=new rs(this.collider.shape);else if(this.collider.shape instanceof lr)this._geometry=new es(this.collider.shape);else if(this.collider.shape instanceof Zn)this._geometry=new ts(this.collider.shape);else throw new Error("VRMSpringBoneColliderHelper: Unknown collider shape type detected");let t=new pt.LineBasicMaterial({color:16711935,depthTest:!1,depthWrite:!1});this._line=new pt.LineSegments(this._geometry,t),this.add(this._line)}dispose(){this._geometry.dispose()}updateMatrixWorld(e){this.collider.updateWorldMatrix(!0,!1),this.matrix.copy(this.collider.matrixWorld);let t=this.matrix.elements;this._geometry.worldScale=is.set(t[0],t[1],t[2]).length(),this._geometry.update(),super.updateMatrixWorld(e)}},ns=class extends bt.BufferGeometry{constructor(e){super(),this.worldScale=1,this._currentRadius=0,this._currentTail=new bt.Vector3,this._springBone=e,this._attrPos=new bt.BufferAttribute(new Float32Array(294),3),this.setAttribute("position",this._attrPos),this._attrIndex=new bt.BufferAttribute(new Uint16Array(194),1),this.setIndex(this._attrIndex),this._buildIndex(),this.update()}update(){let e=!1,t=this._springBone.settings.hitRadius/this.worldScale;this._currentRadius!==t&&(this._currentRadius=t,e=!0),this._currentTail.equals(this._springBone.initialLocalChildPosition)||(this._currentTail.copy(this._springBone.initialLocalChildPosition),e=!0),e&&this._buildPosition()}_buildPosition(){for(let e=0;e<32;e++){let t=e/16*Math.PI;this._attrPos.setXYZ(e,Math.cos(t),Math.sin(t),0),this._attrPos.setXYZ(32+e,0,Math.cos(t),Math.sin(t)),this._attrPos.setXYZ(64+e,Math.sin(t),0,Math.cos(t))}this.scale(this._currentRadius,this._currentRadius,this._currentRadius),this.translate(this._currentTail.x,this._currentTail.y,this._currentTail.z),this._attrPos.setXYZ(96,0,0,0),this._attrPos.setXYZ(97,this._currentTail.x,this._currentTail.y,this._currentTail.z),this._attrPos.needsUpdate=!0}_buildIndex(){for(let e=0;e<32;e++){let t=(e+1)%32;this._attrIndex.setXY(e*2,e,t),this._attrIndex.setXY(64+e*2,32+e,32+t),this._attrIndex.setXY(128+e*2,64+e,64+t)}this._attrIndex.setXY(192,96,97),this._attrIndex.needsUpdate=!0}},os=new mt.Vector3,as=class extends mt.Group{constructor(e){super(),this.matrixAutoUpdate=!1,this.springBone=e,this._geometry=new ns(this.springBone);let t=new mt.LineBasicMaterial({color:16776960,depthTest:!1,depthWrite:!1});this._line=new mt.LineSegments(this._geometry,t),this.add(this._line)}dispose(){this._geometry.dispose()}updateMatrixWorld(e){this.springBone.bone.updateWorldMatrix(!0,!1),this.matrix.copy(this.springBone.bone.matrixWorld);let t=this.matrix.elements;this._geometry.worldScale=os.set(t[0],t[1],t[2]).length(),this._geometry.update(),super.updateMatrixWorld(e)}},Wt=class extends Ar.Object3D{constructor(e){super(),this.colliderMatrix=new Ar.Matrix4,this.shape=e}updateWorldMatrix(e,t){super.updateWorldMatrix(e,t),ss(this.colliderMatrix,this.matrixWorld,this.shape.offset)}};function ss(e,t,r){let i=t.elements;e.copy(t),r&&(e.elements[12]=i[0]*r.x+i[4]*r.y+i[8]*r.z+i[12],e.elements[13]=i[1]*r.x+i[5]*r.y+i[9]*r.z+i[13],e.elements[14]=i[2]*r.x+i[6]*r.y+i[10]*r.z+i[14])}var ls=new $n.Matrix4;function us(e){return e.invert?e.invert():e.getInverse(ls.copy(e)),e}var hs=class{constructor(e){this._inverseCache=new qn.Matrix4,this._shouldUpdateInverse=!0,this.matrix=e;let t={set:(r,i,n)=>(this._shouldUpdateInverse=!0,r[i]=n,!0)};this._originalElements=e.elements,e.elements=new Proxy(e.elements,t)}get inverse(){return this._shouldUpdateInverse&&(us(this._inverseCache.copy(this.matrix)),this._shouldUpdateInverse=!1),this._inverseCache}revert(){this.matrix.elements=this._originalElements}},Jr=new be.Matrix4,Ft=new be.Vector3,tr=new be.Vector3,rr=new be.Vector3,ir=new be.Vector3,ds=new be.Matrix4,ur=class{constructor(e,t,r={},i=[]){this._currentTail=new be.Vector3,this._prevTail=new be.Vector3,this._boneAxis=new be.Vector3,this._worldSpaceBoneLength=0,this._center=null,this._initialLocalMatrix=new be.Matrix4,this._initialLocalRotation=new be.Quaternion,this._initialLocalChildPosition=new be.Vector3;var n,o,s,l,a,u;this.bone=e,this.bone.matrixAutoUpdate=!1,this.child=t,this.settings={hitRadius:(n=r.hitRadius)!=null?n:0,stiffness:(o=r.stiffness)!=null?o:1,gravityPower:(s=r.gravityPower)!=null?s:0,gravityDir:(a=(l=r.gravityDir)==null?void 0:l.clone())!=null?a:new be.Vector3(0,-1,0),dragForce:(u=r.dragForce)!=null?u:.4},this.colliderGroups=i}get dependencies(){let e=new Set,t=this.bone.parent;t&&e.add(t);for(let r=0;r<this.colliderGroups.length;r++)for(let i=0;i<this.colliderGroups[r].colliders.length;i++)e.add(this.colliderGroups[r].colliders[i]);return e}get center(){return this._center}set center(e){var t;(t=this._center)!=null&&t.userData.inverseCacheProxy&&(this._center.userData.inverseCacheProxy.revert(),delete this._center.userData.inverseCacheProxy),this._center=e,this._center&&(this._center.userData.inverseCacheProxy||(this._center.userData.inverseCacheProxy=new hs(this._center.matrixWorld)))}get initialLocalChildPosition(){return this._initialLocalChildPosition}get _parentMatrixWorld(){return this.bone.parent?this.bone.parent.matrixWorld:Jr}setInitState(){this._initialLocalMatrix.copy(this.bone.matrix),this._initialLocalRotation.copy(this.bone.quaternion),this.child?this._initialLocalChildPosition.copy(this.child.position):this._initialLocalChildPosition.copy(this.bone.position).normalize().multiplyScalar(.07);let e=this._getMatrixWorldToCenter();this.bone.localToWorld(this._currentTail.copy(this._initialLocalChildPosition)).applyMatrix4(e),this._prevTail.copy(this._currentTail),this._boneAxis.copy(this._initialLocalChildPosition).normalize()}reset(){this.bone.quaternion.copy(this._initialLocalRotation),this.bone.updateMatrix(),this.bone.matrixWorld.multiplyMatrices(this._parentMatrixWorld,this.bone.matrix);let e=this._getMatrixWorldToCenter();this.bone.localToWorld(this._currentTail.copy(this._initialLocalChildPosition)).applyMatrix4(e),this._prevTail.copy(this._currentTail)}update(e){if(e<=0)return;this._calcWorldSpaceBoneLength();let t=tr.copy(this._boneAxis).transformDirection(this._initialLocalMatrix).transformDirection(this._parentMatrixWorld);ir.copy(this._currentTail).add(Ft.subVectors(this._currentTail,this._prevTail).multiplyScalar(1-this.settings.dragForce)).applyMatrix4(this._getMatrixCenterToWorld()).addScaledVector(t,this.settings.stiffness*e).addScaledVector(this.settings.gravityDir,this.settings.gravityPower*e),rr.setFromMatrixPosition(this.bone.matrixWorld),ir.sub(rr).normalize().multiplyScalar(this._worldSpaceBoneLength).add(rr),this._collision(ir),this._prevTail.copy(this._currentTail),this._currentTail.copy(ir).applyMatrix4(this._getMatrixWorldToCenter());let r=ds.multiplyMatrices(this._parentMatrixWorld,this._initialLocalMatrix).invert();this.bone.quaternion.setFromUnitVectors(this._boneAxis,Ft.copy(ir).applyMatrix4(r).normalize()).premultiply(this._initialLocalRotation),this.bone.updateMatrix(),this.bone.matrixWorld.multiplyMatrices(this._parentMatrixWorld,this.bone.matrix)}_collision(e){for(let t=0;t<this.colliderGroups.length;t++)for(let r=0;r<this.colliderGroups[t].colliders.length;r++){let i=this.colliderGroups[t].colliders[r],n=i.shape.calculateCollision(i.colliderMatrix,e,this.settings.hitRadius,Ft);if(n<0){e.addScaledVector(Ft,-n),e.sub(rr);let o=e.length();e.multiplyScalar(this._worldSpaceBoneLength/o).add(rr)}}}_calcWorldSpaceBoneLength(){Ft.setFromMatrixPosition(this.bone.matrixWorld),this.child?tr.setFromMatrixPosition(this.child.matrixWorld):(tr.copy(this._initialLocalChildPosition),tr.applyMatrix4(this.bone.matrixWorld)),this._worldSpaceBoneLength=Ft.sub(tr).length()}_getMatrixCenterToWorld(){return this._center?this._center.matrixWorld:Jr}_getMatrixWorldToCenter(){return this._center?this._center.userData.inverseCacheProxy.inverse:Jr}};function cs(e,t){let r=[],i=e;for(;i!==null;)r.unshift(i),i=i.parent;r.forEach(n=>{t(n)})}function ai(e,t){e.children.forEach(r=>{t(r)||ai(r,t)})}function ps(e){var t;let r=new Map;for(let i of e){let n=i;do{let o=((t=r.get(n))!=null?t:0)+1;if(o===e.size)return n;r.set(n,o),n=n.parent}while(n!==null)}return null}var yn=class{constructor(){this._joints=new Set,this._sortedJoints=[],this._hasWarnedCircularDependency=!1,this._ancestors=[],this._objectSpringBonesMap=new Map,this._isSortedJointsDirty=!1,this._relevantChildrenUpdated=this._relevantChildrenUpdated.bind(this)}get joints(){return this._joints}get springBones(){return console.warn("VRMSpringBoneManager: springBones is deprecated. use joints instead."),this._joints}get colliderGroups(){let e=new Set;return this._joints.forEach(t=>{t.colliderGroups.forEach(r=>{e.add(r)})}),Array.from(e)}get colliders(){let e=new Set;return this.colliderGroups.forEach(t=>{t.colliders.forEach(r=>{e.add(r)})}),Array.from(e)}addJoint(e){this._joints.add(e);let t=this._objectSpringBonesMap.get(e.bone);t==null&&(t=new Set,this._objectSpringBonesMap.set(e.bone,t)),t.add(e),this._isSortedJointsDirty=!0}addSpringBone(e){console.warn("VRMSpringBoneManager: addSpringBone() is deprecated. use addJoint() instead."),this.addJoint(e)}deleteJoint(e){this._joints.delete(e),this._objectSpringBonesMap.get(e.bone).delete(e),this._isSortedJointsDirty=!0}deleteSpringBone(e){console.warn("VRMSpringBoneManager: deleteSpringBone() is deprecated. use deleteJoint() instead."),this.deleteJoint(e)}setInitState(){this._sortJoints();for(let e=0;e<this._sortedJoints.length;e++){let t=this._sortedJoints[e];t.bone.updateMatrix(),t.bone.updateWorldMatrix(!1,!1),t.setInitState()}}reset(){this._sortJoints();for(let e=0;e<this._sortedJoints.length;e++){let t=this._sortedJoints[e];t.bone.updateMatrix(),t.bone.updateWorldMatrix(!1,!1),t.reset()}}update(e){this._sortJoints();for(let t=0;t<this._ancestors.length;t++)this._ancestors[t].updateWorldMatrix(t===0,!1);for(let t=0;t<this._sortedJoints.length;t++){let r=this._sortedJoints[t];r.bone.updateMatrix(),r.bone.updateWorldMatrix(!1,!1),r.update(e),ai(r.bone,this._relevantChildrenUpdated)}}_sortJoints(){if(!this._isSortedJointsDirty)return;let e=[],t=new Set,r=new Set,i=new Set;for(let o of this._joints)this._insertJointSort(o,t,r,e,i);this._sortedJoints=e;let n=ps(i);this._ancestors=[],n&&(this._ancestors.push(n),ai(n,o=>{var s,l;return((l=(s=this._objectSpringBonesMap.get(o))==null?void 0:s.size)!=null?l:0)>0?!0:(this._ancestors.push(o),!1)})),this._isSortedJointsDirty=!1}_insertJointSort(e,t,r,i,n){if(r.has(e))return;if(t.has(e)){this._hasWarnedCircularDependency||(console.warn("VRMSpringBoneManager: Circular dependency detected"),this._hasWarnedCircularDependency=!0);return}t.add(e);let o=e.dependencies;for(let s of o){let l=!1,a=null;cs(s,u=>{let m=this._objectSpringBonesMap.get(u);if(m)for(let c of m)l=!0,this._insertJointSort(c,t,r,i,n);else l||(a=u)}),a&&n.add(a)}i.push(e),r.add(e)}_relevantChildrenUpdated(e){var t,r;return((r=(t=this._objectSpringBonesMap.get(e))==null?void 0:t.size)!=null?r:0)>0?!0:(e.updateWorldMatrix(!1,!1),!1)}},wn="VRMC_springBone_extended_collider",ms=new Set(["1.0","1.0-beta"]),fs=new Set(["1.0"]),Kn=class zt{get name(){return zt.EXTENSION_NAME}constructor(t,r){var i;this.parser=t,this.jointHelperRoot=r?.jointHelperRoot,this.colliderHelperRoot=r?.colliderHelperRoot,this.useExtendedColliders=(i=r?.useExtendedColliders)!=null?i:!0}afterRoot(t){return Mr(this,null,function*(){t.userData.vrmSpringBoneManager=yield this._import(t)})}_import(t){return Mr(this,null,function*(){let r=yield this._v1Import(t);if(r!=null)return r;let i=yield this._v0Import(t);return i??null})}_v1Import(t){return Mr(this,null,function*(){var r,i,n,o,s;let l=t.parser.json;if(((r=l.extensionsUsed)==null?void 0:r.indexOf(zt.EXTENSION_NAME))===-1)return null;let a=new yn,u=yield t.parser.getDependencies("node"),m=(i=l.extensions)==null?void 0:i[zt.EXTENSION_NAME];if(!m)return null;let c=m.specVersion;if(!ms.has(c))return console.warn(`VRMSpringBoneLoaderPlugin: Unknown ${zt.EXTENSION_NAME} specVersion "${c}"`),null;let d=(n=m.colliders)==null?void 0:n.map((p,v)=>{var y,S,L,D,B,h,H,W,F,k,O,Me,fe,he,we;let de=u[p.node];if(de==null)return console.warn(`VRMSpringBoneLoaderPlugin: The collider #${v} attempted to reference a node #${p.node} but not found. Skipping the collider`),null;let Re=p.shape,Te=(y=p.extensions)==null?void 0:y[wn];if(this.useExtendedColliders&&Te!=null){let Se=Te.specVersion;if(!fs.has(Se))console.warn(`VRMSpringBoneLoaderPlugin: Unknown ${wn} specVersion "${Se}". Fallbacking to the ${zt.EXTENSION_NAME} definition`);else{let le=Te.shape;if(le.sphere)return this._importSphereCollider(de,{offset:new Be.Vector3().fromArray((S=le.sphere.offset)!=null?S:[0,0,0]),radius:(L=le.sphere.radius)!=null?L:0,inside:(D=le.sphere.inside)!=null?D:!1});if(le.capsule)return this._importCapsuleCollider(de,{offset:new Be.Vector3().fromArray((B=le.capsule.offset)!=null?B:[0,0,0]),radius:(h=le.capsule.radius)!=null?h:0,tail:new Be.Vector3().fromArray((H=le.capsule.tail)!=null?H:[0,0,0]),inside:(W=le.capsule.inside)!=null?W:!1});if(le.plane)return this._importPlaneCollider(de,{offset:new Be.Vector3().fromArray((F=le.plane.offset)!=null?F:[0,0,0]),normal:new Be.Vector3().fromArray((k=le.plane.normal)!=null?k:[0,0,1])})}}if(Re.sphere)return this._importSphereCollider(de,{offset:new Be.Vector3().fromArray((O=Re.sphere.offset)!=null?O:[0,0,0]),radius:(Me=Re.sphere.radius)!=null?Me:0,inside:!1});if(Re.capsule)return this._importCapsuleCollider(de,{offset:new Be.Vector3().fromArray((fe=Re.capsule.offset)!=null?fe:[0,0,0]),radius:(he=Re.capsule.radius)!=null?he:0,tail:new Be.Vector3().fromArray((we=Re.capsule.tail)!=null?we:[0,0,0]),inside:!1});console.warn(`VRMSpringBoneLoaderPlugin: The collider #${v} has no valid shape. Skipping the collider`)}),f=(o=m.colliderGroups)==null?void 0:o.map((p,v)=>{var y;return{colliders:((y=p.colliders)!=null?y:[]).map(S=>{let L=d?.[S];return L??(console.warn(`VRMSpringBoneLoaderPlugin: The collider group #${v} attempted to reference a collider #${S} but not found. Skipping the collider`),null)}).filter(S=>S!=null),name:p.name}});return(s=m.springs)==null||s.forEach((p,v)=>{var y;let S=p.joints,L=(y=p.colliderGroups)==null?void 0:y.map(h=>{let H=f?.[h];return H??(console.warn(`VRMSpringBoneLoaderPlugin: The spring #${v} attempted to reference a collider group #${h} but not found. Skipping the collider group`),null)}).filter(h=>h!=null),D=p.center!=null?u[p.center]:void 0,B;S.forEach(h=>{if(B){let H=B.node,W=u[H],F=h.node,k=u[F],O={hitRadius:B.hitRadius,dragForce:B.dragForce,gravityPower:B.gravityPower,stiffness:B.stiffness,gravityDir:B.gravityDir!=null?new Be.Vector3().fromArray(B.gravityDir):void 0},Me=this._importJoint(W,k,O,L);D&&(Me.center=D),a.addJoint(Me)}B=h})}),a.setInitState(),a})}_v0Import(t){return Mr(this,null,function*(){var r,i,n;let o=t.parser.json;if(((r=o.extensionsUsed)==null?void 0:r.indexOf("VRM"))===-1)return null;let s=(i=o.extensions)==null?void 0:i.VRM,l=s?.secondaryAnimation;if(!l)return null;let a=l?.boneGroups;if(!a)return null;let u=new yn,m=yield t.parser.getDependencies("node"),c=(n=l.colliderGroups)==null?void 0:n.map((d,f)=>{var p;let v=m[d.node];return v==null?(console.warn(`VRMSpringBoneLoaderPlugin: The collider group #${f} attempted to reference a node #${d.node} but not found. Skipping the collider group`),null):{colliders:((p=d.colliders)!=null?p:[]).map((y,S)=>{var L,D,B;let h=new Be.Vector3(0,0,0);return y.offset&&h.set((L=y.offset.x)!=null?L:0,(D=y.offset.y)!=null?D:0,y.offset.z?-y.offset.z:0),this._importSphereCollider(v,{offset:h,radius:(B=y.radius)!=null?B:0,inside:!1})})}});return a?.forEach((d,f)=>{let p=d.bones;p&&p.forEach(v=>{var y,S,L,D;let B=m[v];if(B==null){console.warn(`VRMSpringBoneLoaderPlugin: The spring bone group #${f} attempted to reference a node #${v} but not found. Skipping the node`);return}let h=new Be.Vector3;d.gravityDir?h.set((y=d.gravityDir.x)!=null?y:0,(S=d.gravityDir.y)!=null?S:0,(L=d.gravityDir.z)!=null?L:0):h.set(0,-1,0);let H=d.center!=null?m[d.center]:void 0,W={hitRadius:d.hitRadius,dragForce:d.dragForce,gravityPower:d.gravityPower,stiffness:d.stiffiness,gravityDir:h},F=(D=d.colliderGroups)==null?void 0:D.map(k=>{let O=c?.[k];return O??(console.warn(`VRMSpringBoneLoaderPlugin: The spring #${f} attempted to reference a collider group #${k} but not found. Skipping the collider group`),null)}).filter(k=>k!=null);B.traverse(k=>{var O;let Me=(O=k.children[0])!=null?O:null,fe=this._importJoint(k,Me,W,F);H&&(fe.center=H),u.addJoint(fe)})})}),t.scene.updateMatrixWorld(),u.setInitState(),u})}_importJoint(t,r,i,n){let o=new ur(t,r,i,n);if(this.jointHelperRoot){let s=new as(o);this.jointHelperRoot.add(s),s.renderOrder=this.jointHelperRoot.renderOrder}return o}_importSphereCollider(t,r){let i=new Jn(r),n=new Wt(i);if(t.add(n),this.colliderHelperRoot){let o=new Zr(n);this.colliderHelperRoot.add(o),o.renderOrder=this.colliderHelperRoot.renderOrder}return n}_importCapsuleCollider(t,r){let i=new lr(r),n=new Wt(i);if(t.add(n),this.colliderHelperRoot){let o=new Zr(n);this.colliderHelperRoot.add(o),o.renderOrder=this.colliderHelperRoot.renderOrder}return n}_importPlaneCollider(t,r){let i=new Zn(r),n=new Wt(i);if(t.add(n),this.colliderHelperRoot){let o=new Zr(n);this.colliderHelperRoot.add(o),o.renderOrder=this.colliderHelperRoot.renderOrder}return n}};Kn.EXTENSION_NAME="VRMC_springBone";var gs=Kn,eo=class{get name(){return"VRMLoaderPlugin"}constructor(e,t){var r,i,n,o,s,l,a,u,m,c;this.parser=e;let d=t?.helperRoot,f=t?.autoUpdateHumanBones;this.expressionPlugin=(r=t?.expressionPlugin)!=null?r:new Oo(e),this.firstPersonPlugin=(i=t?.firstPersonPlugin)!=null?i:new No(e),this.humanoidPlugin=(n=t?.humanoidPlugin)!=null?n:new Go(e,{helperRoot:d,autoUpdateHumanBones:f}),this.lookAtPlugin=(o=t?.lookAtPlugin)!=null?o:new oa(e,{helperRoot:d}),this.metaPlugin=(s=t?.metaPlugin)!=null?s:new la(e),this.mtoonMaterialPlugin=(l=t?.mtoonMaterialPlugin)!=null?l:new wa(e),this.materialsHDREmissiveMultiplierPlugin=(a=t?.materialsHDREmissiveMultiplierPlugin)!=null?a:new Ta(e),this.materialsV0CompatPlugin=(u=t?.materialsV0CompatPlugin)!=null?u:new Ia(e),this.springBonePlugin=(m=t?.springBonePlugin)!=null?m:new gs(e,{colliderHelperRoot:d,jointHelperRoot:d}),this.nodeConstraintPlugin=(c=t?.nodeConstraintPlugin)!=null?c:new Ja(e,{helperRoot:d})}beforeRoot(){return fr(this,null,function*(){yield this.materialsV0CompatPlugin.beforeRoot(),yield this.mtoonMaterialPlugin.beforeRoot()})}loadMesh(e){return fr(this,null,function*(){return yield this.mtoonMaterialPlugin.loadMesh(e)})}getMaterialType(e){let t=this.mtoonMaterialPlugin.getMaterialType(e);return t??null}extendMaterialParams(e,t){return fr(this,null,function*(){yield this.materialsHDREmissiveMultiplierPlugin.extendMaterialParams(e,t),yield this.mtoonMaterialPlugin.extendMaterialParams(e,t)})}afterRoot(e){return fr(this,null,function*(){yield this.metaPlugin.afterRoot(e),yield this.humanoidPlugin.afterRoot(e),yield this.expressionPlugin.afterRoot(e),yield this.lookAtPlugin.afterRoot(e),yield this.firstPersonPlugin.afterRoot(e),yield this.springBonePlugin.afterRoot(e),yield this.nodeConstraintPlugin.afterRoot(e),yield this.mtoonMaterialPlugin.afterRoot(e);let t=e.userData.vrmMeta,r=e.userData.vrmHumanoid;if(t&&r){let i=new ha({scene:e.scene,expressionManager:e.userData.vrmExpressionManager,firstPerson:e.userData.vrmFirstPerson,humanoid:r,lookAt:e.userData.vrmLookAt,meta:t,materials:e.userData.vrmMToonMaterials,springBoneManager:e.userData.vrmSpringBoneManager,nodeConstraintManager:e.userData.vrmNodeConstraintManager});e.userData.vrm=i}})}};function vs(e){let t=new Set;return e.traverse(r=>{if(!r.isMesh)return;let i=r;t.add(i)}),t}function Rn(e,t,r){if(t.size===1){let o=t.values().next().value;if(o.weight===1)return e[o.index]}let i=new Float32Array(e[0].count*3),n=0;if(r)n=1;else for(let o of t)n+=o.weight;for(let o of t){let s=e[o.index],l=o.weight/n;for(let a=0;a<s.count;a++)i[a*3+0]+=s.getX(a)*l,i[a*3+1]+=s.getY(a)*l,i[a*3+2]+=s.getZ(a)*l}return new to.BufferAttribute(i,3)}function Ms(e){var t;let r=vs(e.scene),i=new Map,n=(t=e.expressionManager)==null?void 0:t.expressionMap;if(n!=null)for(let[o,s]of Object.entries(n)){let l=new Set;for(let a of s.binds)if(a instanceof wr){if(a.weight!==0)for(let u of a.primitives){let m=i.get(u);m==null&&(m=new Map,i.set(u,m));let c=m.get(o);c==null&&(c=new Set,m.set(o,c)),c.add(a)}l.add(a)}for(let a of l)s.deleteBind(a)}for(let o of r){let s=i.get(o);if(s==null)continue;let l=o.geometry.morphAttributes;o.geometry.morphAttributes={};let a=o.geometry.clone();o.geometry=a;let u=a.morphTargetsRelative,m=l.position!=null,c=l.normal!=null,d={},f={},p=[];if(m||c){m&&(d.position=[]),c&&(d.normal=[]);let v=0;for(let[y,S]of s)m&&(d.position[v]=Rn(l.position,S,u)),c&&(d.normal[v]=Rn(l.normal,S,u)),n?.[y].addBind(new wr({index:v,weight:1,primitives:[o]})),f[y]=v,p.push(0),v++}a.morphAttributes=d,o.morphTargetDictionary=f,o.morphTargetInfluences=p}}function Tr(e,t,r){if(e.getComponent)return e.getComponent(t,r);{let i=e.array[t*e.itemSize+r];return e.normalized&&(i=ro.MathUtils.denormalize(i,e.array)),i}}function no(e,t,r,i){e.setComponent?e.setComponent(t,r,i):(e.normalized&&(i=io.MathUtils.normalize(i,e.array)),e.array[t*e.itemSize+r]=i)}function _s(e){var t;let r=xs(e),i=new Set;for(let c of r)i.has(c.geometry)&&(c.geometry=Ps(c.geometry)),i.add(c.geometry);let n=new Map;for(let c of i){let d=c.getAttribute("skinIndex"),f=(t=n.get(d))!=null?t:new Map;n.set(d,f);let p=c.getAttribute("skinWeight"),v=ys(d,p);f.set(p,v)}let o=new Map;for(let c of r){let d=ws(c,n);o.set(c,d)}let s=[];for(let[c,d]of o){let f=!1;for(let p of s)if(Rs(d,p.boneInverseMap)){f=!0,p.meshes.add(c);for(let[v,y]of d)p.boneInverseMap.set(v,y);break}f||s.push({boneInverseMap:d,meshes:new Set([c])})}let l=new Map,a=new Kr,u=new Kr,m=new Kr;for(let c of s){let{boneInverseMap:d,meshes:f}=c,p=Array.from(d.keys()),v=Array.from(d.values()),y=new Yt.Skeleton(p,v),S=u.getOrCreate(y);for(let L of f){let D=L.geometry.getAttribute("skinIndex"),B=a.getOrCreate(D),h=L.skeleton.bones,H=h.map(k=>m.getOrCreate(k)).join(","),W=`${B};${S};${H}`,F=l.get(W);F==null&&(F=D.clone(),Ts(F,h,p),l.set(W,F)),L.geometry.setAttribute("skinIndex",F)}for(let L of f)L.bind(y,new Yt.Matrix4)}}function xs(e){let t=new Set;return e.traverse(r=>{if(!r.isSkinnedMesh)return;let i=r;t.add(i)}),t}function ys(e,t){let r=new Set;for(let i=0;i<e.count;i++)for(let n=0;n<e.itemSize;n++){let o=Tr(e,i,n);Tr(t,i,n)!==0&&r.add(o)}return r}function ws(e,t){let r=new Map,i=e.skeleton,n=e.geometry,o=n.getAttribute("skinIndex"),s=n.getAttribute("skinWeight"),l=t.get(o),a=l?.get(s);if(!a)throw new Error("Unreachable. attributeUsedIndexSetMap does not know the skin index attribute or the skin weight attribute.");for(let u of a)r.set(i.bones[u],i.boneInverses[u]);return r}function Rs(e,t){for(let[r,i]of e.entries()){let n=t.get(r);if(n!=null&&!Es(i,n))return!1}return!0}function Ts(e,t,r){let i=new Map;for(let o of t)i.set(o,i.size);let n=new Map;for(let[o,s]of r.entries()){let l=i.get(s);n.set(l,o)}for(let o=0;o<e.count;o++)for(let s=0;s<e.itemSize;s++){let l=Tr(e,o,s),a=n.get(l);no(e,o,s,a)}e.needsUpdate=!0}function Es(e,t,r){if(r=r||1e-4,e.elements.length!=t.elements.length)return!1;for(let i=0,n=e.elements.length;i<n;i++)if(Math.abs(e.elements[i]-t.elements[i])>r)return!1;return!0}var Kr=class{constructor(){this._objectIndexMap=new Map,this._index=0}get(e){return this._objectIndexMap.get(e)}getOrCreate(e){let t=this._objectIndexMap.get(e);return t==null&&(t=this._index,this._objectIndexMap.set(e,t),this._index++),t}};function Ps(e){var t,r,i,n;let o=new Yt.BufferGeometry;o.name=e.name,o.setIndex(e.index);for(let[s,l]of Object.entries(e.attributes))o.setAttribute(s,l);for(let[s,l]of Object.entries(e.morphAttributes)){let a=s;o.morphAttributes[a]=l.concat()}o.morphTargetsRelative=e.morphTargetsRelative,o.groups=[];for(let s of e.groups)o.addGroup(s.start,s.count,s.materialIndex);return o.boundingSphere=(r=(t=e.boundingSphere)==null?void 0:t.clone())!=null?r:null,o.boundingBox=(n=(i=e.boundingBox)==null?void 0:i.clone())!=null?n:null,o.drawRange.start=e.drawRange.start,o.drawRange.count=e.drawRange.count,o.userData=e.userData,o}function Tn(e){if(Object.values(e).forEach(t=>{t!=null&&t.isTexture&&t.dispose()}),e.isShaderMaterial){let t=e.uniforms;t&&Object.values(t).forEach(r=>{let i=r.value;i!=null&&i.isTexture&&i.dispose()})}e.dispose()}function Ss(e){let t=e.geometry;t&&t.dispose();let r=e.skeleton;r&&r.dispose();let i=e.material;i&&(Array.isArray(i)?i.forEach(n=>Tn(n)):i&&Tn(i))}function As(e){e.traverse(Ss)}function bs(e,t){var r,i;console.warn("VRMUtils.removeUnnecessaryJoints: removeUnnecessaryJoints is deprecated. Use combineSkeletons instead. combineSkeletons contributes more to the performance improvement. This function will be removed in the next major version.");let n=(r=t?.experimentalSameBoneCounts)!=null?r:!1,o=[];e.traverse(a=>{a.type==="SkinnedMesh"&&o.push(a)});let s=new Map,l=0;for(let a of o){let u=a.geometry.getAttribute("skinIndex");if(s.has(u))continue;let m=new Map,c=new Map;for(let d=0;d<u.count;d++)for(let f=0;f<u.itemSize;f++){let p=Tr(u,d,f),v=m.get(p);v==null&&(v=m.size,m.set(p,v),c.set(v,p)),no(u,d,f,v)}u.needsUpdate=!0,s.set(u,c),l=Math.max(l,m.size)}for(let a of o){let u=a.geometry.getAttribute("skinIndex"),m=s.get(u),c=[],d=[],f=n?l:m.size;for(let v=0;v<f;v++){let y=(i=m.get(v))!=null?i:0;c.push(a.skeleton.bones[y]),d.push(a.skeleton.boneInverses[y])}let p=new br.Skeleton(c,d);a.bind(p,new br.Matrix4)}}function Ls(e,t){let r=e.position.count,i=new Array(r),n=0,o=t.array;for(let s=0;s<o.length;s++){let l=o[s];i[l]||(i[l]=!0,n++)}return{isVertexUsed:i,vertexCount:r,verticesUsed:n}}function Is(e){let t=[],r=[],i=0;for(let n=0;n<e.length;n++)if(e[n]){let o=i++;t[n]=o,r[o]=n}return{originalIndexNewIndexMap:t,newIndexOriginalIndexMap:r}}function Vs(e,t){var r,i,n,o;t.name=e.name,t.morphTargetsRelative=e.morphTargetsRelative,e.groups.forEach(s=>{t.addGroup(s.start,s.count,s.materialIndex)}),t.boundingBox=(i=(r=e.boundingBox)==null?void 0:r.clone())!=null?i:null,t.boundingSphere=(o=(n=e.boundingSphere)==null?void 0:n.clone())!=null?o:null,t.setDrawRange(e.drawRange.start,e.drawRange.count),t.userData=e.userData}function Cs(e,t,r){let i=t.array,n=new i.constructor(i.length);for(let o=0;o<i.length;o++){let s=i[o];n[o]=r[s]}e.setIndex(new fi(n,t.itemSize,t.normalized))}function Er(e,t,r){let i=e.constructor,n=new i(t.length*r),o=!0;for(let s=0;s<t.length;s++){let l=t[s]*r,a=s*r;for(let u=0;u<r;u++){let m=e[l+u];n[a+u]=m,o=o&&m===0}}return[n,o]}function Us(e){var t;let r=new Map,i=[];for(let[n,o]of Object.entries(e))if(o.isInterleavedBufferAttribute){let s=o,l=s.data,a=(t=r.get(l))!=null?t:[];r.set(l,a),a.push([n,s])}else{let s=o;i.push([n,s])}return[r,i]}function Os(e,t,r){let[i,n]=Us(t);for(let[o,s]of i){let l=o.array,{stride:a}=o,[u,m]=Er(l,r,a),c=new ft.InterleavedBuffer(u,a);c.setUsage(o.usage);for(let[d,f]of s){let{itemSize:p,offset:v,normalized:y}=f,S=new ft.InterleavedBufferAttribute(c,p,v,y);e.setAttribute(d,S)}}for(let[o,s]of n){let l=s.array,{itemSize:a,normalized:u}=s,[m,c]=Er(l,r,a);e.setAttribute(o,new fi(m,a,u))}}function Hs(e){var t;let r=new Map,i=[];for(let[n,o]of Object.entries(e)){let s=n;for(let l=0;l<o.length;l++){let a=o[l];if(a.isInterleavedBufferAttribute){let u=a,m=u.data,c=(t=r.get(m))!=null?t:[];r.set(m,c),c.push([s,l,u])}else{let u=a;i.push([s,l,u])}}}return[r,i]}function Ns(e,t,r){var i,n;let o=!0,[s,l]=Hs(t),a={};for(let[u,m]of s){let c=u.array,{stride:d}=u,[f,p]=Er(c,r,d);o=o&&p;let v=new ft.InterleavedBuffer(f,d);v.setUsage(u.usage);for(let[y,S,L]of m){let{itemSize:D,offset:B,normalized:h}=L,H=new ft.InterleavedBufferAttribute(v,D,B,h);(i=a[y])!=null||(a[y]=[]),a[y][S]=H}}for(let[u,m,c]of l){let d=c,f=d.array,{itemSize:p,normalized:v}=d,[y,S]=Er(f,r,p);o=o&&S,(n=a[u])!=null||(a[u]=[]),a[u][m]=new fi(y,p,v)}e.morphAttributes=o?{}:a}function Ds(e){let t=new Map;e.traverse(r=>{if(!r.isMesh)return;let i=r,n=i.geometry,o=n.index;if(o==null)return;let s=t.get(n);if(s!=null){i.geometry=s;return}let{isVertexUsed:l,vertexCount:a,verticesUsed:u}=Ls(n.attributes,o);if(u===a)return;let{originalIndexNewIndexMap:m,newIndexOriginalIndexMap:c}=Is(l),d=new ft.BufferGeometry;Vs(n,d),t.set(n,d),Cs(d,o,m),Os(d,n.attributes,c),Ns(d,n.morphAttributes,c),i.geometry=d}),Array.from(t.keys()).forEach(r=>{r.dispose()})}function Bs(e){var t;((t=e.meta)==null?void 0:t.metaVersion)==="0"&&(e.scene.rotation.y=Math.PI)}var tt=class{constructor(){}};tt.combineMorphs=Ms,tt.combineSkeletons=_s,tt.deepDispose=As,tt.removeUnnecessaryJoints=bs,tt.removeUnnecessaryVertices=Ds,tt.rotateVRM0=Bs;var xi={victoria:{name:"N\u1EEF t\xF3c bu\u1ED9c",gender:"f"},vivi:{name:"N\u1EEF t\xF3c bob",gender:"f"},shino:{name:"N\u1EEF t\xF3c d\xE0i",gender:"f"},"hair-m":{name:"Nam",gender:"m"},fumiriya:{name:"Th\u1EA7y gi\xE1o",gender:"m"},shibu:{name:"N\u1EEF \u0111\u1ED3ng ph\u1EE5c",gender:"f"},dshibu:{name:"N\u1EEF v\xE1y hoa t\xEDm",gender:"f"},vita:{gender:"f",donor:!0,cover:!0},"hair-f":{name:"N\u1EEF t\xF3c hai b\xEDm",gender:"f",donor:!0}},yi=new Fs().setMeshoptDecoder(ks);yi.register(e=>new eo(e));yi.register(Hi);var gi=new Map,oo=e=>(gi.has(e)||gi.set(e,fetch(e).then(t=>{if(!t.ok)throw new Error(e+" "+t.status);return t.arrayBuffer()})),gi.get(e)),ru=(e,t="mobile")=>oo(`/assets/vrm/${t}/${e}.vrm`).catch(()=>null),vi=new Map;function Ws(e,t){if(vi.has(t))return vi.get(t);let r=e.image,i=r.width,n=r.height,o=document.createElement("canvas");o.width=i,o.height=n;let s=o.getContext("2d",{willReadFrequently:!0});s.drawImage(r,0,0);let l=s.getImageData(0,0,i,n),a=l.data,u=0;for(let d=0;d<a.length;d+=4)a[d+3]>8&&(u=Math.max(u,.3*a[d]+.59*a[d+1]+.11*a[d+2]));let m=255/Math.max(u,1);for(let d=0;d<a.length;d+=4){let f=Math.min(255,(.3*a[d]+.59*a[d+1]+.11*a[d+2])*m);a[d]=a[d+1]=a[d+2]=f}s.putImageData(l,0,0);let c=new gt.CanvasTexture(o);for(let d of["flipY","wrapS","wrapT","magFilter","minFilter","colorSpace","anisotropy","channel"])c[d]=e[d];return vi.set(t,c),c}var Lr=new Map;function Gs(e,t){for(let r of t)for(let i of["map","shadeMultiplyTexture","normalMap","emissiveMap","matcapTexture","rimMultiplyTexture","shadingShiftTexture","uvAnimationMaskTexture"]){let n=r[i];if(!n||!n.isTexture)continue;let o=e+"|"+r.name+"|"+i;Lr.has(o)?Lr.get(o)!==n&&(n.dispose(),r[i]=Lr.get(o)):Lr.set(o,n)}}function Ys(e){let t=new Map;e.traverse(i=>{if(!i.isSkinnedMesh||Object.keys(i.geometry.morphAttributes).length)return;let n=[].concat(i.material),o=i.parent.uuid+"|"+n[0].uuid+"|"+n.length+"|"+i.skeleton.uuid;t.has(o)||t.set(o,[]),t.get(o).push(i)});let r=0;for(let i of t.values()){if(i.length<2)continue;let n=i[0],o=Object.keys(n.geometry.attributes).sort().join();if(i.some(c=>Object.keys(c.geometry.attributes).sort().join()!==o||!c.matrix.equals(n.matrix)))continue;let s=i.map(c=>{let d=c.geometry.clone();return d.clearGroups(),d}),l=zs(s);if(!l)continue;let a=[].concat(n.material),u=l.index?l.index.count:l.attributes.position.count;if(a.length>1)for(let c=0;c<a.length;c++)l.addGroup(0,u,c);let m=new gt.SkinnedMesh(l,n.material);m.name=n.name,m.bind(n.skeleton,n.bindMatrix),m.position.copy(n.position),m.quaternion.copy(n.quaternion),m.scale.copy(n.scale),m.frustumCulled=!1,n.parent.add(m);for(let c of i)c.parent.remove(c),c.geometry.dispose();r+=i.length-1}return r}var ao=e=>{let t=new Set;return e.traverse(r=>{if(r.isMesh)for(let i of[].concat(r.material))t.add(i)}),[...t]},_i=e=>/HAIR/.test(e)?"hair":/EyeIris/.test(e)?"iris":/_SKIN/.test(e)?"skin":/EyeExtra/.test(e)?"extra":/AccessoryNeck/.test(e)?"neck":/Tops/.test(e)?"tops":/Bottoms/.test(e)?"bottoms":/Shoes/.test(e)?"shoes":"face";async function Ir(e,t="mobile"){let r=performance.now(),i=`/assets/vrm/${t}/${e}.vrm`,n=await oo(i),o=await yi.parseAsync(n.slice(0),"/assets/vrm/"),s=o.userData.vrm;tt.removeUnnecessaryVertices(o.scene),tt.combineSkeletons(o.scene),tt.rotateVRM0(s);let l=Ys(s.scene),a=ao(s.scene);Gs(e+t,a);for(let c of a)for(let d of["map","shadeMultiplyTexture"])c[d]&&c[d].anisotropy<8&&(c[d].anisotropy=8,c[d].needsUpdate=!0);for(let c of a){let d=_i(c.name);if(d!=="hair"&&d!=="iris"&&d!=="neck"||!c.map)continue;let f=c.map,p=Ws(f,e+t+c.name);c.map=p,c.shadeMultiplyTexture===f&&(c.shadeMultiplyTexture=p),c.userData.base=c.color.clone(),c.userData.shade=c.shadeColorFactor?c.shadeColorFactor.clone():null}let u=0,m=0;return s.scene.traverse(c=>{if(!c.isMesh)return;c.frustumCulled=!1;let d=_i([].concat(c.material)[0].name);d==="extra"&&(c.visible=!1),c.castShadow=d==="hair"||d==="skin"&&!Object.keys(c.geometry.morphAttributes).length||d==="tops",c.userData.vrmKind=d,m++,u+=(c.geometry.index?c.geometry.index.count:c.geometry.attributes.position.count)/3}),{vrm:s,ms:Math.round(performance.now()-r),tris:Math.round(u),prims:m,merged:l}}var Mi=new gt.Color;function Vr(e,{hair:t,eye:r,skin:i,bow:n}={}){e.scene.traverse(o=>{if(o.isMesh)for(let s of[].concat(o.material)){if(s.isOutline||!s.color)continue;let l=_i(s.name);l==="hair"&&t?(s.color.set(t),s.shadeColorFactor&&s.shadeColorFactor.copy(Mi.set(t).multiplyScalar(.618))):l==="iris"&&r?(s.color.set(r),s.shadeColorFactor&&s.shadeColorFactor.set(r)):l==="neck"&&n?(s.color.set(n),s.shadeColorFactor&&s.shadeColorFactor.copy(Mi.set(n).multiplyScalar(.62))):l==="skin"&&i&&(s.color.set(i),s.shadeColorFactor&&(s.userData.sh0??=s.shadeColorFactor.clone(),s.shadeColorFactor.copy(s.userData.sh0).multiply(Mi.set(i))))}})}function so(e,t,r){e.humanoid.update(),e.scene.updateMatrixWorld(!0);let i=new gt.Vector3;e.scene.traverse(n=>{if(!n.isSkinnedMesh||n.userData.vrmKind!==t||!n.geometry.index)return;n.userData.cutY=r+.04;let o=n.geometry,s=o.attributes.position,l=new Float32Array(s.count);for(let d=0;d<s.count;d++)i.fromBufferAttribute(s,d),n.applyBoneTransform(d,i),i.applyMatrix4(n.matrixWorld),l[d]=i.y;let a=o.index.array,u=[];for(let d=0;d<a.length;d+=3)(l[a[d]]+l[a[d+1]]+l[a[d+2]])/3>=r&&u.push(a[d],a[d+1],a[d+2]);o.setIndex(u),o.clearGroups();let m=u.length,c=[].concat(n.material);if(c.length>1)for(let d=0;d<c.length;d++)o.addGroup(0,m,d)})}var wi=(e,t)=>{let r=!1;return e.scene.traverse(i=>{i.isMesh&&i.userData.vrmKind===t&&(r=!0)}),r};function Ri(e,t){e.scene.traverse(r=>{r.isMesh&&r.userData.vrmKind&&t.includes(r.userData.vrmKind)&&(r.visible=!1)})}var lo=e=>ao(e.scene).filter(t=>t.isOutline);import*as U from"three";var Ti=1.618033988749895,uo=(e,t)=>"#"+new U.Color(e).multiplyScalar(t).getHexString(),st=Object.fromEntries(ki.map(e=>[e.id,{robe:uo(e.col,.3),trim:uo(e.col2,.8),name:e.name,bow:e.col}]));st.teacher={robe:"#2b3352",trim:"#d4b45a",name:"Th\u1EA7y c\xF4",bow:"#d4b45a"};st.school={robe:"#d8232a",trim:"#d8232a",name:"Tr\u01B0\u1EDDng Rubik",bow:"#d8232a"};var Ei={robe:"#3a6fcc",trim:"#d4a24a",quan:"#f6f1e6",name:"\xC1o d\xE0i"},ye=(e,t,r)=>{let i=Math.max(0,Math.min(1,(r-e)/(t-e)));return i*i*(3-2*i)},q=(e,t,r)=>e+(t-e)*r,jt=class{constructor(){this.P=[],this.C=[],this.I=[],this.W=[],this.idx=[]}v(t,r,i,n,o=null){let s=Object.keys(n).filter(a=>n[a]>1e-4).sort((a,u)=>n[u]-n[a]).slice(0,4),l=s.reduce((a,u)=>a+n[u],0)||1;this.P.push(t,r,i),this.C.push(...o||[1,1,1]);for(let a=0;a<4;a++)this.I.push(s[a]!==void 0?+s[a]:0),this.W.push(s[a]!==void 0?n[s[a]]/l:0);return this.P.length/3-1}tri(t,r,i){this.idx.push(t,r,i)}quad(t,r,i,n){this.idx.push(t,r,i,t,i,n)}grid(t,r=!1){for(let i=0;i+1<t.length;i++)for(let n=0;n+1<t[i].length;n++){let o=t[i][n],s=t[i+1][n],l=t[i+1][n+1],a=t[i][n+1];r?this.quad(o,a,l,s):this.quad(o,s,l,a)}}box(t,r,i,n,o,s,l,a,u){let m=(d,f,p)=>t.clone().addScaledVector(r,d*o).addScaledVector(i,f*s).addScaledVector(n,p*l),c=[[[1,-1,-1],[1,1,-1],[1,1,1],[1,-1,1]],[[-1,-1,1],[-1,1,1],[-1,1,-1],[-1,-1,-1]],[[-1,1,-1],[-1,1,1],[1,1,1],[1,1,-1]],[[-1,-1,1],[-1,-1,-1],[1,-1,-1],[1,-1,1]],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]];for(let d of c){let f=d.map(p=>{let v=m(...p);return this.v(v.x,v.y,v.z,a,u)});this.quad(...f)}}geometry(){let t=new U.BufferGeometry;return t.setAttribute("position",new U.Float32BufferAttribute(this.P,3)),t.setAttribute("color",new U.Float32BufferAttribute(this.C,3)),t.setAttribute("skinIndex",new U.Uint16BufferAttribute(this.I,4)),t.setAttribute("skinWeight",new U.Float32BufferAttribute(this.W,4)),t.setIndex(this.idx),t.computeVertexNormals(),t.computeBoundingSphere(),t}};function Cr(e,t,r,i=!1){let n=new hi({color:new U.Color(e),shadeColorFactor:new U.Color(e).multiplyScalar(.62),shadingToonyFactor:.88,shadingShiftFactor:-.05,vertexColors:i});if(n.name="outfit",n.side=U.FrontSide,!r)return[n];let o=n.clone();return o.name="outfit (Outline)",o.isOutline=!0,o.side=U.BackSide,o.outlineWidthMode="worldCoordinates",o.outlineWidthFactor=.0028*t,o.outlineColorFactor=new U.Color("#2a1e2c"),o.outlineLightingMixFactor=1,o.vertexColors=i,[n,o]}function ho(e,t,r={}){let i=e.humanoid,n=g=>i.getRawBoneNode(g),o=()=>new U.Vector3;e.humanoid.update(),t.updateMatrixWorld(!0);let s=g=>{let M=n(g);return M?M.getWorldPosition(o()):null},l=s("hips"),a=s("spine"),u=s("chest"),m=s("upperChest")||u.clone(),c=s("neck"),d=s("head"),f=s("leftUpperArm"),p=s("leftLowerArm"),v=s("leftHand"),y=s("rightUpperArm"),S=s("rightLowerArm"),L=s("rightHand"),D=s("leftLowerLeg"),B=s("leftFoot"),h=d.y/1.38,H=Math.abs(f.x),W=.02*h,F=new Map,k=o(),O=[],Me=[];t.traverse(g=>{if(!g.isSkinnedMesh)return;let M=g.userData.vrmKind;if(!["skin","tops","bottoms","hair","neck"].includes(M)||r.aodai&&M==="bottoms")return;let R=Object.keys(g.geometry.morphAttributes).length,_=g.geometry.attributes.position,w=_.count>6e3?2:1;for(let x=0;x<_.count;x+=w){if(k.fromBufferAttribute(_,x),g.applyBoneTransform(x,k),k.applyMatrix4(g.matrixWorld),M==="hair"){O.push(k.clone());continue}if(R){Me.push(k.clone());continue}if(g.userData.cutY!==void 0&&k.y<g.userData.cutY||k.y>l.y-.05*h&&Math.abs(k.x)>H*.92)continue;let b=Math.floor(k.y/W),P=F.get(b);P||F.set(b,P={x:0,z0:9,z1:-9}),P.x=Math.max(P.x,Math.abs(k.x)),P.z0=Math.min(P.z0,k.z),P.z1=Math.max(P.z1,k.z)}});let fe=g=>{let M=Math.floor(g/W),R={x:0,z0:9,z1:-9};for(let _=-2;_<=2;_++){let w=F.get(M+_);w&&(R.x=Math.max(R.x,w.x),R.z0=Math.min(R.z0,w.z0),R.z1=Math.max(R.z1,w.z1))}return R.x===0&&(R.x=.12*h,R.z0=-.1*h,R.z1=.1*h),R},he=c.y+.012*h,we=q(D.y,B.y,1/Ti),de=.03*h,Re=fe(l.y),Te={rx:Re.x+de,zf:(Re.z1-Re.z0)/2+de,zc:(Re.z1+Re.z0)/2};Te.zb=Te.zf;let Se=g=>{if(g>=f.y){let x=ye(f.y,he,g),b=fe(he-.01*h),P=(b.z1+b.z0)/2,C=(b.z1-b.z0)/2+de*.7,I=fe(f.y-.04*h),E=(I.z1+I.z0)/2,A=(I.z1-I.z0)/2+de;return{y:g,rx:q(H*1.02,b.x+de*.8,x),zf:q(A,C,x),zb:q(A,C,x),zc:q(E,P,x)}}if(g>=l.y){let x=fe(g),b=(x.z1+x.z0)/2,P=(x.z1-x.z0)/2;return{y:g,rx:Math.max(x.x+de,Te.rx*.9),zf:P+de,zb:P+de,zc:b}}let M=(l.y-g)/(l.y-we),R=fe(g),_=q(Te.zc,(R.z1+R.z0)/2,.5),w=9;return{y:g,rx:Math.min(Math.max(Te.rx,R.x+de),w)*(1+(r.aodai?.06:.146)*M),zf:Math.min(Math.max(Te.zf,R.z1-_+de),w*.8)+.03*h*M,zb:Math.min(Math.max(Te.zb,_-R.z0+de),w*.8)+.045*h*M,zc:_}},le=g=>g>u.y?q(.2,.62,ye(u.y,he,g)):g>l.y?q(.1,.2,ye(l.y,u.y,g)):r.closed?q(.1,.05,ye(l.y,we,g)):q(.1,.3,ye(l.y,we,g)),We=[];{let g=[he,q(he,f.y,.5),f.y,q(f.y,u.y,.5),u.y,a.y,q(a.y,l.y,.5),l.y];We.push(...g);let M=7;for(let R=1;R<=M;R++)We.push(q(l.y,we,R/M))}let ce=We.map(Se);for(let g=0;g<2;g++)for(let M=1;M+1<ce.length;M++)for(let R of["rx","zf","zb"])ce[M].y<f.y&&(ce[M][R]=Math.max(ce[M][R],(ce[M-1][R]+ce[M+1][R])/2*.98));let Oe=(g,M,R=0)=>new U.Vector3((g.rx+R)*Math.sin(M),g.y,g.zc+((Math.cos(M)>=0?g.zf:g.zb)+R)*Math.cos(M)),T=[],ee=new Map,X=(g,M)=>M?(ee.has(g)||(ee.set(g,T.length),T.push(M)),ee.get(g)):-1,$=X("upper",n("upperChest")||n("chest")),pe=X("chest",n("chest")),Ce=X("spine",n("spine")),Ie=X("hips",n("hips")),Ge=X("neck",n("neck")),ge=X("head",n("head")),vt=X("lleg",n("leftUpperLeg")),hr=X("rleg",n("rightUpperLeg")),qt=X("larm",n("leftUpperArm")),dr=X("lfore",n("leftLowerArm")),$t=X("rarm",n("rightUpperArm")),cr=X("rfore",n("rightLowerArm")),pr=X("rhand",n("rightHand")),Ye=4,It=[...Array(Ye)].map((g,M)=>Math.PI/2+Math.PI*(M+.5)/Ye),Ve=[],Nr=Se(l.y-.03*h),Dr=ce[ce.length-1],Zt=n("hips");for(let g=0;g<Ye;g++){let M=new U.Bone,R=new U.Bone;M.name="robe-spring-"+g,R.name=M.name+"-tail",Zt.add(M),M.position.copy(Zt.worldToLocal(Oe(Nr,It[g],-.02*h))),M.updateMatrixWorld(!0),M.add(R),R.position.copy(M.worldToLocal(Oe(Dr,It[g],-.02*h))),R.updateMatrixWorld(!0),Ve.push(X("ch"+g,M)),Ve.b0=Ve.b0||[],Ve.b0.push(M),Ve.b1=Ve.b1||[],Ve.b1.push(R)}let Mt=(g,M,R)=>{let _={};if(g>=u.y){_[$]=1;let w=ye(f.y-.1*h,f.y,g)*ye(H*.55,H,Math.abs(R))*.4;w>0&&(_[R>0?qt:$t]=w,_[$]=1-w)}else if(g>=a.y){let w=ye(a.y,u.y,g);_[pe]=w,_[Ce]=1-w}else if(g>=l.y){let w=ye(l.y,a.y,g);_[Ce]=w,_[Ie]=1-w}else{let w=ye(l.y,we,g),x=Math.cos(M),b=Math.sin(M);if(x>=0){let P=.5*ye(0,.618,w)*ye(.1,.8,x);_[b>=0?vt:hr]=P,_[Ie]=1-P}else{let P=ye(0,.3,w)*ye(0,.3,-x),C=((M%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-It[0])/(Math.PI/Ye);C=Math.max(0,Math.min(Ye-1,C));let I=Math.floor(Math.min(C,Ye-1.0001)),E=C-I;_[Ve[I]]=P*(1-E),_[Ve[Math.min(I+1,Ye-1)]]=(_[Ve[Math.min(I+1,Ye-1)]]||0)+P*E,_[Ie]=1-P}}return _},Z=new jt,j=new jt,je=new jt,Qe={},_t=24;if(r.robe!==!1){let g=_=>{let w=le(_.y);return[...Array(_t)].map((x,b)=>w+(2*Math.PI-2*w)*b/(_t-1))},M=(_,w,x)=>_.grid(ce.map(b=>g(b).map(P=>{let C=Oe(b,P,w);return _.v(C.x,C.y,C.z,Mt(C.y,P,C.x))})),x),R=(_,w,x,b,P)=>_.grid(w.map(C=>x.map(I=>{let E=Oe(C,I,b);return _.v(E.x,E.y,E.z,Mt(E.y,I,E.x))})),P);if(r.aodai){let w=ce.filter(J=>J.y>=l.y-1e-6),x=ce.filter(J=>J.y<=l.y+1e-6),b=[...Array(_t+1)].map((J,ue)=>2*Math.PI*ue/_t);R(Z,w,b,0,!1),R(Z,w,b,-.007*h,!0);for(let[J,ue]of[[-Math.PI/2+.16,Math.PI/2-.16],[Math.PI/2+.16,3*Math.PI/2-.16]]){let K=[...Array(13)].map((me,_e)=>q(J,ue,_e/12));R(Z,x,K,0,!1),R(Z,x,K,-.007*h,!0),R(j,[Se(we+.03*h),ce[ce.length-1]],K,.0035*h,!1)}let P=fe(he+.02*h),C=(P.z1+P.z0)/2,I=Math.min(P.x,.06*h)+.012*h,E=Math.min((P.z1-P.z0)/2,.06*h)+.012*h,A=20,V=(J,ue,K,me)=>[...Array(A+1)].map((_e,Ae)=>{let oe=2*Math.PI*Ae/A;return J.v(I*K*Math.sin(oe),ue,C+E*K*Math.cos(oe),me)}),N=[he-.012*h,1.08,{[$]:1}],G=[he+.04*h,1,{[Ge]:.5,[$]:.5}];Z.grid([V(Z,...N),V(Z,...G)],!0),Z.grid([V(Z,...N),V(Z,...G)]),j.grid([V(j,G[0]-.006*h,1.012,G[2]),V(j,G[0]+.002*h,1.012,G[2])],!0);let Y=new U.Vector3(1,0,0),Q=new U.Vector3(0,1,0),z=new U.Vector3(0,0,1);for(let J=0;J<5;J++){let ue=(J+.5)/5,K=q(-.012*h,-H*.62,ue),me=q(he-.02*h,f.y-.07*h,ue),_e=Se(me),Ae=Oe(_e,Math.asin(Math.max(-1,Math.min(1,K/_e.rx))),.004*h);j.box(Ae,Y,Q,z,.007*h,.0045*h,.003*h,{[me>=u.y?$:pe]:1})}}else{M(Z,0,!1),M(Z,-.007*h,!0);let _=(x,b,P,C,I,E=2)=>{let A=[];for(let V=0;V<ce.length;V++){let N=ce[V];N.y>x+1e-6||N.y<b-1e-6||A.push([...Array(E+1)].map((G,Y)=>{let Q=q(P(N),C(N),Y/E),z=Oe(N,Q,I);return j.v(z.x,z.y,z.z,Mt(z.y,Q,z.x))}))}j.grid(A)},w=.032*h;_(he,we,x=>le(x.y),x=>le(x.y)+w/Math.max(x.rx,.05),.003*h),_(he,we,x=>-le(x.y)-w/Math.max(x.rx,.05),x=>-le(x.y),.003*h);{let x=ce[ce.length-1],b={...Se(we+.045*h)},P=g(x),C=(I,E)=>P.map(A=>{let V=Oe(I,A,E);return j.v(V.x,V.y,V.z,Mt(V.y,A,V.x))});j.grid([C(b,.0035*h),C(x,.0035*h)])}}if(r.closed&&!r.aodai){let _=l.y+.03*h,w=q(l.y,D.y,1.15),x=5,b=48,P=[];for(let C=0;C<=x;C++){let I=C/x,E=q(_,w,I),A=Se(E),V=.93+.06*I;P.push([...Array(b+1)].map((N,G)=>{let Y=2*Math.PI*G/b,Q=1+(G%2?.035:-.01)*I,z=new U.Vector3(A.rx*V*Q*Math.sin(Y),E,A.zc+(Math.cos(Y)>=0?A.zf:A.zb)*V*Q*Math.cos(Y));return Z.v(z.x,z.y,z.z,Mt(z.y,Y,z.x))}))}Z.grid(P),Z.grid(P.map(C=>C.map(I=>{let E=Z.P.slice(I*3,I*3+3);return Z.v(E[0]*.985,E[1],E[2]*.985,{[Ie]:1})})),!0)}if(r.hood!==!1){let _=he+.035*h,w=f.y-.17*h,x=7,b=9,P=[],C=[];for(let I=0;I<=x;I++){let E=I/x,A=q(_,w,E),V=Se(A),N=[];for(let G=0;G<=b;G++){let Y=G/b,Q=Math.PI+q(-.95,.95,Y)*(.7+.3*Math.sin(Math.PI*E)),z=.006*h+.05*h*Math.sin(Math.PI*Math.min(1,E*1.25))*Math.sin(Math.PI*Y),J=Oe(V,Q,z);N.push(Z.v(J.x,J.y+.02*h*Math.sin(Math.PI*Y)*(1-E),J.z,{[$]:1})),I===0&&C.push(J)}P.push(N)}Z.grid(P);for(let I=0;I+1<C.length;I++){let E=C[I],A=C[I+1],V=.016*h,N=j.v(E.x,E.y,E.z,{[$]:1}),G=j.v(A.x,A.y,A.z,{[$]:1}),Y=j.v(A.x,A.y+V,A.z*1.02,{[$]:1}),Q=j.v(E.x,E.y+V,E.z*1.02,{[$]:1});j.quad(N,G,Y,Q),j.quad(N,Q,Y,G)}}for(let[_,w,x,b,P]of[[f,p,v,qt,dr],[y,S,L,$t,cr]]){let C=Math.sign(_.x),I=x.x-_.x,E=(w.x-_.x)/I,A=[-.12,.05,.25,E-.06,E+.06,.72,.9,1.02],V=14,N=A.map(z=>{let J=_.x+I*z,ue=q(_.y,x.y,Math.max(0,z))-.006*h,K=(z<E?q(.084,.078,Math.max(0,z)/E):q(.078,r.aodai?.07:.104,ye(E,1.02,z)))*h,me=z<.12?{[$]:1-ye(-.12,.12,z),[b]:ye(-.12,.12,z)}:{[b]:1-ye(E-.08,E+.08,z),[P]:ye(E-.08,E+.08,z)};return[...Array(V+1)].map((_e,Ae)=>{let oe=2*Math.PI*Ae/V;return[J,ue+K*Math.cos(oe),_.z+K*Math.sin(oe)*1.05,me]})}),G=C>0;Z.grid(N.map(z=>z.map(([J,ue,K,me])=>Z.v(J,ue,K,me))),G),j.grid(N.map(z=>z.map(([J,ue,K,me])=>{let _e=z.reduce((oe,Ee)=>oe+Ee[1],0)/z.length,Ae=_.z;return j.v(J,_e+(ue-_e)*.93,Ae+(K-Ae)*.93,me)})),!G);let Y=N[N.length-1],Q=N[N.length-2];j.grid([Q,Y].map((z,J)=>z.map(([ue,K,me,_e])=>{let Ae=z.reduce((Ee,Ne)=>Ee+Ne[1],0)/z.length,oe=1.012+J*.004;return j.v(J?ue:q(Q[0][0],Y[0][0],.6),Ae+(K-Ae)*oe,_.z+(me-_.z)*oe,_e)})),G)}}let xt=new jt;if(r.aodai)for(let g of["left","right"]){let M=s(g+"UpperLeg"),R=s(g+"LowerLeg"),_=s(g+"Foot");if(!M||!R||!_)continue;let w=X(g[0]+"leg",n(g+"UpperLeg")),x=X(g[0]+"shin",n(g+"LowerLeg")),b=14,P=[{x:M.x*.7,y:l.y+.02*h,z:M.z},M,R,{x:_.x,y:_.y+.035*h,z:_.z}],C=A=>{for(let V=0;V+1<P.length;V++){let N=P[V],G=P[V+1];if(A<=N.y+1e-6&&A>=G.y-1e-6){let Y=(N.y-A)/(N.y-G.y||1);return[q(N.x,G.x,Y),q(N.z,G.z,Y)]}}return[_.x,_.z]},I=[P[0].y,M.y,q(M.y,R.y,.5),R.y+.03*h,R.y-.03*h,q(R.y,P[3].y,.5),P[3].y],E=A=>I.map(V=>{let[N,G]=C(V),Y=q(.095,.088,ye(P[0].y,P[3].y,V))*h*A,Q=ye(R.y-.04*h,R.y+.04*h,V),z=V>M.y?{[Ie]:.5,[w]:.5}:{[w]:Q,[x]:1-Q};return[...Array(b+1)].map((J,ue)=>{let K=2*Math.PI*ue/b;return xt.v(N+Y*Math.sin(K),V,G+Y*Math.cos(K),z)})});xt.grid(E(1),!1),xt.grid(E(.96),!0)}if(r.scarf){let g=fe(he-.015*h),M=(g.z1+g.z0)/2,R=Math.min(g.x,.07*h)+.03*h,_=Math.min((g.z1-g.z0)/2,.07*h)+.03*h,w=.017*h,x=he-.012*h,b=24,P=8,C=[];for(let Y=0;Y<=b;Y++){let Q=2*Math.PI*Y/b,z=new U.Vector3(R*Math.sin(Q),x,M+_*Math.cos(Q)),J=new U.Vector3(Math.sin(Q),0,Math.cos(Q));C.push([...Array(P+1)].map((ue,K)=>{let me=2*Math.PI*K/P,_e=z.clone().addScaledVector(J,w*Math.cos(me)).add(new U.Vector3(0,w*1.3*Math.sin(me),0));return j.v(_e.x,_e.y,_e.z,{[Ge]:.5,[$]:.5})}))}j.grid(C);let I=[8,1,2,1,5],E=I.reduce((Y,Q)=>Y+Q,0),A=.032*h,V=.008*h,N=10,G=Y=>fe(Y).z1+.012*h;for(let[Y,Q,z,J]of[[.035,.06,.3*h,0],[-.03,-.1,.23*h,.012*h]]){let K=[];for(let oe=0;oe<=16;oe++){let Ee=oe/16,Ne=x-.006*h-z*Ee,zr=Y*h+Q*z*Ee+.01*h*Math.sin(Ee*Math.PI),it=G(Ne)+V+J,Lo=A*(1+.15*Ee);K.push({t:Ee,pts:[...Array(N+1)].map((al,Io)=>{let Ui=2*Math.PI*Io/N;return new U.Vector3(zr+Lo*Math.cos(Ui),Ne,it+V*Math.sin(Ui))})})}let me=oe=>{let Ee=oe*E,Ne=0;for(;Ne<I.length-1&&Ee>I[Ne];)Ee-=I[Ne],Ne++;return Ne%2?Z:j};for(let oe=0;oe<16;oe++){let Ee=me((K[oe].t+K[oe+1].t)/2),Ne=K[oe].pts.map(it=>Ee.v(it.x,it.y,it.z,{[$]:1})),zr=K[oe+1].pts.map(it=>Ee.v(it.x,it.y,it.z,{[$]:1}));Ee.grid([Ne,zr],!0)}let _e=K[16].pts,Ae=_e[0].y;for(let oe=0;oe<7;oe++){let Ee=_e[Math.round(oe*N/2/6)];j.box(new U.Vector3(Ee.x,Ae-.012*h,Ee.z),new U.Vector3(1,0,0),new U.Vector3(0,1,0),new U.Vector3(0,0,1),.0022*h,.012*h,.0022*h,{[$]:1})}}}if(r.tie){let g=he-.045*h,M=fe(g).z1+.008*h,R=new U.Vector3(1,0,0),_=new U.Vector3(0,1,0),w=new U.Vector3(0,0,1);j.box(new U.Vector3(0,g,M),R,_,w,.018*h,.016*h,.008*h,{[$]:1});let x=u.y-.05*h,b=4;for(let P=0;P<b;P++){let C=q(g-.014*h,x,P/b),I=q(g-.014*h,x,(P+1)/b),E=q(.018,.03,(P+.5)/b)*h,A=fe((C+I)/2).z1+.006*h;(P%2?j:Z).box(new U.Vector3(0,(C+I)/2,A),R,_,w,E,(C-I)/2+4e-4,.004*h,{[C>u.y?$:pe]:1})}}let yt=d.y+.2*h,He=d.x,Xe=d.z;if(O.length){let g=-9,M=0,R=0,_=0;for(let w of O)Math.abs(w.x-d.x)<.12*h&&(g=Math.max(g,w.y));for(let w of O)w.y>g-.06*h&&(M+=w.x,R+=w.z,_++);yt=g,_&&(He=M/_,Xe=R/_)}if(r.hat==="beret"){let g={[ge]:1},M=16,R=5,_=.118*h,w=.13*h*Ti*.618,x=yt-.058*h,b=[];for(let E=0;E<=R;E++){let A=E/R,V=A<.38?q(_,w,A/.38):w*Math.cos((A-.38)/.62*Math.PI/2),N=x+.055*h*Math.sin(A*Math.PI/2);b.push([...Array(M+1)].map((G,Y)=>{let Q=2*Math.PI*Y/M;return Z.v(He+.02*h*A+V*Math.sin(Q),N+.013*h*A*Math.sin(Q),Xe+V*Math.cos(Q),g)}))}Z.grid(b,!0);let P=new U.Vector3(1,0,0),C=new U.Vector3(0,1,0),I=new U.Vector3(0,0,1);j.box(new U.Vector3(He+.02*h,x+.062*h,Xe),P,C,I,.008*h,.01*h,.008*h,g),Qe.hatY=x}else if(r.hat==="band"){let g={[ge]:1},M=24,R=yt-.06*h,_=[],w=.105*h,x=.115*h;{let b=0,P=0;for(let C of O)Math.abs(C.y-R)<.01*h&&(b=Math.max(b,Math.abs(C.x-He)),P=Math.max(P,Math.abs(C.z-Xe)));b&&(w=b+.006*h),P&&(x=P+.006*h)}for(let[b,P]of[[-.009,1],[.009,1]])_.push([...Array(M+1)].map((C,I)=>{let E=2*Math.PI*I/M,A=.035*h*Math.cos(E);return j.v(He+w*P*Math.sin(E),R+b*h+A,Xe+x*P*Math.cos(E),g)}));j.grid(_,!0)}else if(r.hat){let g=yt-.075*h,M=.21*h,R=.118*h,_=1.6/Math.pow(Ti,3)*h*.9,w={[ge]:1},x=16,b=[0,1].map(E=>[...Array(x+1)].map((A,V)=>{let N=2*Math.PI*V/x,G=E?M:R*.98;return Z.v(He+G*Math.sin(N),g-(E?.012*h:0),Xe+G*Math.cos(N),w)}));Z.grid(b),Z.grid(b.map(E=>E.map(A=>{let V=Z.P.slice(A*3,A*3+3);return Z.v(V[0],V[1]-.008*h,V[2],w)})),!0);let P=7,C=[];for(let E=0;E<=P;E++){let A=E/P,V=R*(1-A)*(1-.15*A),N=.09*h*A*A*A,G=g+_*A-.04*h*A*A*A;C.push([...Array(x+1)].map((Y,Q)=>{let z=2*Math.PI*Q/x;return Z.v(He+V*Math.sin(z),G,Xe-N+V*Math.cos(z),w)}))}Z.grid(C,!0);let I=[0,1].map(E=>[...Array(x+1)].map((A,V)=>{let N=2*Math.PI*V/x,G=E*.07,Y=R*(1-G)*1.03;return j.v(He+Y*Math.sin(N),g+_*G,Xe+Y*Math.cos(N),w)}));j.grid(I,!0),Qe.hatY=g}let Vt=s("leftEye"),wt=s("rightEye"),qe=Vt&&wt?(Vt.y+wt.y)/2:d.y+.075*h,Ct=Vt&&wt?Math.abs(Vt.x-wt.x)/2:.032*h,Ut=d.z+.09*h;{let g=-9;for(let M of Me)Math.abs(M.y-qe)<.015*h&&Math.abs(M.x)<Ct+.03*h&&(g=Math.max(g,M.z));g>-9&&(Ut=g)}let Br={y:qe,x:d.x,ex:Ct,z:Ut,hx:He,hz:Xe,hy:d.y,hz0:d.z};if(r.glasses==="round"){let g=Ut+.012*h,M={[ge]:1},R=new U.Vector3(1,0,0),_=new U.Vector3(0,1,0),w=new U.Vector3(0,0,1),x=.0032*h,b=.025*h;for(let P of[-1,1]){let C=d.x+P*Ct;if(r.glasses==="round")for(let A=0;A<14;A++){let V=2*Math.PI*A/14,N=2*Math.PI*(A+1)/14,G=new U.Vector3(C+b*Math.cos((V+N)/2),qe+b*Math.sin((V+N)/2),g),Y=new U.Vector3(-Math.sin((V+N)/2),Math.cos((V+N)/2),0);j.box(G,Y,new U.Vector3().crossVectors(w,Y),w,b*Math.PI/14+5e-4,x,x,M)}else{let E=b*1.12,A=b*.78;j.box(new U.Vector3(C,qe+A,g),R,_,w,E+x,x,x,M),j.box(new U.Vector3(C,qe-A,g),R,_,w,E+x,x,x,M),j.box(new U.Vector3(C-E,qe,g),R,_,w,x,A,x,M),j.box(new U.Vector3(C+E,qe,g),R,_,w,x,A,x,M)}let I=C+P*(r.glasses==="round"?b:b*1.12);j.box(new U.Vector3(I+P*.004*h,qe+.006*h,g-.045*h),w,_,R,.045*h,x*.8,x*.8,M)}j.box(new U.Vector3(d.x,qe+.006*h,g+.002*h),R,_,w,Ct-b*1.05,x*.8,x*.8,M)}if(r.wand){let g=L.clone().add(new U.Vector3(-.045*h,-.012*h,.012*h)),M=new U.Vector3(-.15,.12,1).normalize(),R={[pr]:1},_=new U.Vector3(1,0,0).cross(M).normalize(),w=new U.Vector3().crossVectors(M,_),x=.32*h,b=[.42,.27,.16],P=[.25,.15,.09],C=[.75,.92,1],I=6;for(let E=0;E<I;E++){let A=E/I,V=(E+1)/I,N=q(.0095,.005,A)*h,G=q(.0095,.005,V)*h,Y=E<2?P:b;for(let Q=0;Q<6;Q++){let z=2*Math.PI*Q/6,J=2*Math.PI*(Q+1)/6,ue=(me,_e,Ae)=>g.clone().addScaledVector(M,(me-.2)*x).addScaledVector(_,_e*Math.cos(Ae)).addScaledVector(w,_e*Math.sin(Ae)),K=[ue(A,N,z),ue(V,G,z),ue(V,G,J),ue(A,N,J)].map(me=>je.v(me.x,me.y,me.z,R,Y));je.quad(K[0],K[3],K[2],K[1])}}j.box(g.clone().addScaledVector(M,.8*x+.008*h),_,w,M,.006*h,.006*h,.01*h,R)}let Ot=new U.Skeleton(T),lt=[],Jt=r.aodai?Ei:st[r.house]||st.long,Rt=Cr(Jt.robe,h,!0),Tt=Cr(Jt.trim,h,!1),Fr=Cr("#6b4528",h,!1),Ht=(g,M,R)=>{if(!g.idx.length)return null;let _=g.geometry();M.length>1&&(_.addGroup(0,_.index.count,0),_.addGroup(0,_.index.count,1));let w=new U.SkinnedMesh(_,M.length>1?M:M[0]);return w.name=R,w.frustumCulled=!1,w.castShadow=R==="robe",t.add(w),w.updateMatrixWorld(!0),w.bind(Ot,w.matrixWorld),lt.push(w),w};Qe.robe=Ht(Z,Rt,"robe"),Qe.trim=Ht(j,Tt,"trim"),Qe.wand=Ht(je,Fr,"wand"),Qe.quan=xt.idx.length?Ht(xt,Cr(Ei.quan,h,!0),"quan"):null;let kr=lt.reduce((g,M)=>g+M.geometry.index.count/3,0);if(r.robe!==!1&&e.springBoneManager){let g=e.springBoneManager,M={name:"robe-legs",colliders:[]},R=(I,E,A)=>{let V=n(I),N=n(E);if(!V||!N)return;let G=new Wt(new lr({offset:new U.Vector3,tail:V.worldToLocal(N.getWorldPosition(o())),radius:A}));V.add(G),M.colliders.push(G)};R("leftUpperLeg","leftLowerLeg",.085*h),R("rightUpperLeg","rightLowerLeg",.085*h),R("leftLowerLeg","leftFoot",.07*h),R("rightLowerLeg","rightFoot",.07*h),Ve.b0.forEach((I,E)=>g.addJoint(new ur(I,Ve.b1[E],{stiffness:.9,gravityPower:.6,dragForce:.55,hitRadius:.04*h},[M])));let _={name:"robe-back",colliders:[]},w=n("spine"),x=Se(u.y),b=Se(l.y),P=.07*h,C=new Wt(new lr({offset:w.worldToLocal(new U.Vector3(0,u.y+.05*h,x.zc-x.zb+P)),tail:w.worldToLocal(new U.Vector3(0,l.y-.1*h,b.zc-b.zb+P)),radius:P}));w.add(C),_.colliders.push(C);for(let I of g.joints)I.bone.name.startsWith("robe-spring")||(I.colliderGroups=[...I.colliderGroups,_])}let mr=[Rt[1]].filter(Boolean);return{group:lt,parts:Qe,tris:kr,outlines:mr,S:h,headTop:yt,eye:Br,mats:{robe:Rt[0],robeOutline:Rt[1],trim:Tt[0]},house:r.house,robeCol:null,aodai:!!r.aodai,setHouse(g){this.house=g;let M=this.aodai?Ei:st[g]||st.long;for(let[R,_]of[[Rt[0],this.robeCol||M.robe],[Tt[0],M.trim]])R.color.set(_),R.shadeColorFactor.set(_).multiplyScalar(.62)},setRobe(g){this.robeCol=g||null,this.setHouse(this.house)},setWand(g){Qe.wand&&(Qe.wand.visible=!!g)}}}import*as Fe from"three";import{clone as js}from"three/addons/utils/SkeletonUtils.js";var Si={shino:{name:"D\xE0i th\u1EB3ng",g:"f"},victoria:{name:"Bu\u1ED9c l\u1EC7ch",g:"f"},vivi:{name:"Bob b\xFAi",g:"f"},shibu:{name:"Ng\u1EAFn k\u1EB9p",g:"fm"},dshibu:{name:"Bob m\xE1i b\u1EB1ng",g:"f"},vita:{name:"T\xE9m x\xF9",g:"fm",drop:/HAIR_03/},"hair-m":{name:"Nam t\xE9m",g:"m"},fumiriya:{name:"Nam m\xE1i d\xE0i",g:"m"}},Ur=e=>/^HairJoint/.test(e.name),co=(e,t)=>{let r=e.getRawBoneNode("leftEye"),i=e.getRawBoneNode("rightEye");if(!r||!i)return null;let n=r.getWorldPosition(new Fe.Vector3),o=i.getWorldPosition(t);return{c:n.clone().add(o).multiplyScalar(.5),d:n.distanceTo(o)}},Pi=new Map;function Qs(e,t){let r=e+t;if(Pi.has(r))return Pi.get(r);let i=Ir(e,t).then(({vrm:n})=>{n.humanoid.update(),n.scene.updateMatrixWorld(!0);let o=n.humanoid.getRawBoneNode("head"),s=new Fe.Bone;s.name="hairkit-"+e,o.matrixWorld.decompose(s.position,s.quaternion,s.scale),s.updateMatrixWorld(!0);let l=new Set;for(let p of o.children.filter(Ur))p.traverse(v=>l.add(v));let a=[],u=(Si[e]||{}).drop;n.scene.traverse(p=>{p.isSkinnedMesh&&p.userData.vrmKind==="hair"&&!(u&&u.test([].concat(p.material)[0].name))&&a.push(p)});let m=a.map(p=>{let v=p.skeleton,y=v.bones.map(L=>l.has(L)?L:s),S=v.bones.map((L,D)=>new Fe.Matrix4().copy(y[D].matrixWorld).invert().multiply(L.matrixWorld).multiply(v.boneInverses[D]));return{m:p,nb:y,inv:S,bind:p.bindMatrix.clone()}});for(let p of o.children.filter(Ur))s.attach(p);for(let p of m)p.m.removeFromParent(),s.add(p.m),p.m.bind(new Fe.Skeleton(p.nb,p.inv),p.bind);let c=co(n.humanoid,new Fe.Vector3),d=c?s.worldToLocal(c.c.clone()):new Fe.Vector3(0,.07,.05),f=[...n.springBoneManager.joints].filter(p=>l.has(p.bone)).map(p=>({b:p.bone.name,c:p.child&&p.child.name,s:{...p.settings,gravityDir:p.settings.gravityDir.clone()}}));return{K:s,eye:d,eyeD:c?c.d:.042,joints:f}});return Pi.set(r,i),i}async function po(e,t,r="mobile"){let i=await Qs(t,r),n=e.humanoid,o=n.getRawBoneNode("head");e.humanoid.update(),e.scene.updateMatrixWorld(!0);let s=[];e.scene.traverse(f=>{f.isMesh&&f.userData.vrmKind==="hair"&&s.push(f)});for(let f of s)f.removeFromParent(),f.geometry.dispose();let l=e.springBoneManager;for(let f of[...l.joints]){let p=f.bone;for(;p&&p!==o&&!Ur(p);)p=p.parent;p&&Ur(p)&&l.deleteJoint(f)}let a=js(i.K);a.traverse(f=>{f.isMesh&&(f.material=Array.isArray(f.material)?f.material.map(p=>p.clone()):f.material.clone(),f.frustumCulled=!1)});let u=co(n,new Fe.Vector3),m=u?u.d/i.eyeD:1,c=u?o.worldToLocal(u.c.clone()):new Fe.Vector3(0,.07,.05);a.position.copy(c).sub(i.eye.clone().multiplyScalar(m)),a.quaternion.identity(),a.scale.setScalar(m),o.add(a),a.updateMatrixWorld(!0);let d=l.colliderGroups;for(let f of i.joints){let p=a.getObjectByName(f.b);p&&l.addJoint(new ur(p,f.c?a.getObjectByName(f.c):null,{...f.s,hitRadius:f.s.hitRadius*m},d))}return a}import*as Pe from"three";import*as Le from"three";var Or={hips:"hips",spine:"spine",chest:"chest",head:"head",upperarml:"leftUpperArm",lowerarml:"leftLowerArm",wristl:"leftHand",upperarmr:"rightUpperArm",lowerarmr:"rightLowerArm",wristr:"rightHand",upperlegl:"leftUpperLeg",lowerlegl:"leftLowerLeg",footl:"leftFoot",toesl:"leftToes",upperlegr:"rightUpperLeg",lowerlegr:"rightLowerLeg",footr:"rightFoot",toesr:"rightToes"},Xs=.16,qs=/^(Idle|Walking_A|Running_A|Jump_|Sit_|Hit_A|Head_No|Head_Yes|Wave|Talk|Laugh|Lecture)/,$s={KL:1,KA:1},mo=null;function vo(){return mo||(mo=Ni(Bi).then(e=>{let t=e.scene;t.updateMatrixWorld(!0);let r=Fi(e.animations,$s,t),i={};for(let o of Object.keys(Or)){let s=t.getObjectByName(o);i[o]={w:s.getWorldQuaternion(new Le.Quaternion),p:s.parent.getWorldQuaternion(new Le.Quaternion),q:s.quaternion.clone(),pos:s.position.clone()}}let n=t.getObjectByName("hips").getWorldPosition(new Le.Vector3).y;return{clips:r,rest:i,hipsY:n,model:t}}))}var Mo=()=>vo(),Ai=new Map,fo=new Le.Quaternion,go=new Le.Quaternion,Zs=new Le.Vector3(0,0,1);async function _o(e,t){if(Ai.has(t))return Ai.get(t);let r=await vo(),i=e.humanoid,n=e.meta.metaVersion==="0",o=v=>i.getNormalizedBoneNode(Or[v]),s=o("hips"),l=s.position.y/r.hipsY,a=s.position.x,u=s.position.z,m=(v,y)=>(y.premultiply(r.rest[v].p).multiply(fo.copy(r.rest[v].w).invert()),n&&(y.x=-y.x,y.z=-y.z),y),c=new Map(r.clips.pose.map(([v,y,S])=>[v+"."+y,S])),d=[];for(let v of Object.keys(Or)){let y=o(v);if(!y)continue;let S=c.get(v+".quaternion");d.push([y,m(v,S?new Le.Quaternion().fromArray(S):r.rest[v].q.clone())])}let p={clips:r.clips.map(v=>{let y=[];for(let S of v.tracks){let[L,D]=S.name.split("."),B=Or[L]&&o(L);if(B){if(D==="quaternion"){let h=S.values.slice(),H=qs.test(v.name)&&/^upperarm/.test(L);H&&go.setFromAxisAngle(Zs,(L.endsWith("l")?-1:1)*Xs);for(let W=0;W<h.length;W+=4){let F=new Le.Quaternion().fromArray(h,W);F.premultiply(r.rest[L].p).multiply(fo.copy(r.rest[L].w).invert()),H&&F.premultiply(go),n&&(F.x=-F.x,F.z=-F.z),F.toArray(h,W)}y.push(new Le.QuaternionKeyframeTrack(B.name+".quaternion",S.times,h))}else if(D==="position"&&L==="hips"){let h=S.values.slice();for(let H=0;H<h.length;H+=3){let W=(h[H]-r.rest.hips.pos.x)*l,F=(h[H+2]-r.rest.hips.pos.z)*l;h[H]=a+(n?-W:W),h[H+1]*=l,h[H+2]=u+(n?-F:F)}y.push(new Le.VectorKeyframeTrack(B.name+".position",S.times,h))}}}return new Le.AnimationClip(v.name,v.duration,y)}),statics:d};return Ai.set(t,p),p}import*as ne from"three";import{mergeGeometries as Js}from"three/addons/utils/BufferGeometryUtils.js";var xo=1.618033988749895,Ks=Math.PI/180,se=new ne.Vector3(1,0,0),Qt=new ne.Vector3(0,1,0),Xt=new ne.Vector3(0,0,1),el=(e,t)=>new ne.Quaternion().setFromAxisAngle(e,t*Ks),ie=(...e)=>e.reduce((t,[r,i])=>el(r,i).multiply(t),new ne.Quaternion),ke=(e,t,r=0,i=0)=>{let n=e==="r"?1:-1;return ie([se,i],[Xt,n*t],[Qt,n*r])},ze=(e,t,r=0)=>{let i=e==="r"?1:-1;return ie([Qt,i*t],[Xt,-i*r])},Lt=e=>e*e*(3-2*e),yo={Wave:{dur:1.618*1.3,n:21,keys:e=>{let t=Lt(Math.min(1,e*5))*Lt(Math.min(1,(1-e)*5)),r=Math.sin(e*Math.PI*2*3)*t;return{rightUpperArm:ke("r",72-118*t,13*t),rightLowerArm:ze("r",8*t,30*t+26*r),rightHand:ie([Xt,-8*r]),leftUpperArm:ke("l",72),leftLowerArm:ze("l",8),head:["+",ie([Xt,6*t],[se,-3*t])],spine:["+",ie([Xt,-3*t])]}}},Joy_Jump:{dur:1.618,n:34,keys:e=>{let t=e*2%1,r=t>.2&&t<.75?Math.sin((t-.2)/.55*Math.PI):0,i=t<=.2?Math.sin(t/.2*Math.PI):t>=.75?Math.sin((t-.75)/.25*Math.PI)*.6:0,n=r;return{hipsY:.21*n-.08*i,rightUpperArm:ke("r",70-125*n,13*n),leftUpperArm:ke("l",70-125*n,13*n),rightLowerArm:ze("r",21*n,13*n),leftLowerArm:ze("l",21*n,13*n),leftUpperLeg:ie([se,-34*i-21*n]),rightUpperLeg:ie([se,-34*i-21*n]),leftLowerLeg:ie([se,55*i+34*n]),rightLowerLeg:ie([se,55*i+34*n]),leftFoot:ie([se,-21*i+13*n]),rightFoot:ie([se,-21*i+13*n]),spine:["+",ie([se,13*i-5*n])],head:["+",ie([se,-8*n])]}}},Read:{dur:1.618*5,n:13,loop:!0,keys:e=>{let t=Math.max(0,Math.sin((e-.55)/.2*Math.PI))*(e>.55&&e<.75?1:0),r=Math.sin(e*Math.PI*2)*2;return{leftUpperArm:ke("l",68,21),leftLowerArm:ze("l",89,21),leftHand:ie([se,-13]),rightUpperArm:ke("r",68,21+8*t),rightLowerArm:ze("r",89+13*t,21),rightHand:ie([se,-13],[Qt,21*t]),head:["+",ie([se,21+r*.5],[Qt,-8*t])],neck:["+",ie([se,5])],spine:["+",ie([se,3+r*.3])]}}},Cast:{dur:1.618*.8,n:21,keys:e=>{let t=e<.38?Lt(e/.38):1,r=e<.38?0:e<.55?Lt((e-.38)/.17):1,i=e>.8?Lt((e-.8)/.2):0,n=1-i;return{rightUpperArm:ke("r",(72-140*t+68*r)*n+72*i,(-21*t+105*r)*n),rightLowerArm:ze("r",(34*t-34*r)*n+8*i,(55*t-55*r)*n),rightHand:ie([se,(-21*t+34*r)*n]),leftUpperArm:ke("l",72-13*r*n,13*r*n),leftLowerArm:ze("l",21*r*n+8),spine:["+",ie([Qt,(13*t-21*r)*n],[se,8*r*n])],head:["+",ie([Qt,(-8*t+13*r)*n])]}}},Celebrate:{dur:1.618*1.618,n:34,keys:e=>{let t=Lt(Math.min(1,e*6))*Lt(Math.min(1,(1-e)*6)),r=Math.max(0,Math.sin(e*Math.PI*6)),i=Math.max(0,Math.sin(e*Math.PI*6+Math.PI)),n=Math.abs(Math.sin(e*Math.PI*3))*t;return{hipsY:.08*n-.03*t,rightUpperArm:ke("r",72-t*(125+21*i),8*t),leftUpperArm:ke("l",72-t*(125+21*r),8*t),rightLowerArm:ze("r",21*t,t*(34-34*i)),leftLowerArm:ze("l",21*t,t*(34-34*r)),leftLowerLeg:ie([se,21*(1-n)*t]),rightLowerLeg:ie([se,21*(1-n)*t]),leftUpperLeg:ie([se,-13*(1-n)*t]),rightUpperLeg:ie([se,-13*(1-n)*t]),head:["+",ie([se,-13*t],[Xt,5*(r-i)])],spine:["+",ie([se,-5*t])]}}},Bow:{dur:1.618,n:13,keys:e=>{let t=Math.sin(Math.min(1,e*1.2)*Math.PI);return{spine:["+",ie([se,21*t])],chest:["+",ie([se,13*t])],head:["+",ie([se,13*t])],rightUpperArm:ke("r",75,8*t),leftUpperArm:ke("l",75,8*t),rightLowerArm:ze("r",21*t),leftLowerArm:ze("l",21*t)}}}},fu=Object.keys(yo);function wo(e,t){let r=e.humanoid,i=e.meta.metaVersion==="0",n=r.getNormalizedBoneNode("hips"),o=new Map;for(let a of t.tracks)o.set(a.name,Array.from(a.values.subarray(0,a.getValueSize())));let s=a=>(i&&(a.x=-a.x,a.z=-a.z),a),l=[];for(let[a,u]of Object.entries(yo)){let m=u.n,c=new Float32Array(m),d=new Map,f=[];for(let S=0;S<m;S++){let L=S/(m-1);c[S]=L*u.dur;let D=u.keys(L);for(let[B,h]of Object.entries(D)){if(B==="hipsY"){f.push(h);continue}let H=r.getNormalizedBoneNode(B);if(!H)continue;let W;if(Array.isArray(h)){let F=o.get(H.name+".quaternion");W=s(h[1].clone()).multiply(F?new ne.Quaternion().fromArray(F):new ne.Quaternion)}else W=s(h.clone());d.has(H.name)||d.set(H.name,new Float32Array(m*4)),W.toArray(d.get(H.name),S*4)}}let p=[];for(let[S,L]of o){let D=S.split(".")[0];S.endsWith(".quaternion")&&!d.has(D)&&p.push(new ne.QuaternionKeyframeTrack(S,[0,u.dur],[...L,...L]))}for(let[S,L]of d)p.push(new ne.QuaternionKeyframeTrack(S+".quaternion",c,L));let v=o.get(n.name+".position")||[n.position.x,n.position.y,n.position.z];if(f.length){let S=new Float32Array(m*3);for(let L=0;L<m;L++)S[L*3]=v[0],S[L*3+1]=v[1]+f[L],S[L*3+2]=v[2];p.push(new ne.VectorKeyframeTrack(n.name+".position",c,S))}else p.push(new ne.VectorKeyframeTrack(n.name+".position",[0,u.dur],[...v,...v]));let y=new ne.AnimationClip(a,u.dur,p);y.userData={loop:!!u.loop},l.push(y)}return l}var Hr=null,bi=null;function Ro(){if(!Hr){let t=new ne.BoxGeometry(.21*xo,.01,.21),r=new ne.BoxGeometry(.21*xo-.02,.018,.2).translate(0,.012,0),i=(n,o)=>{let s=new Float32Array(n.attributes.position.count*3),l=new ne.Color(o);for(let a=0;a<s.length;a+=3)s[a]=l.r,s[a+1]=l.g,s[a+2]=l.b;return n.setAttribute("color",new ne.BufferAttribute(s,3)),n};Hr=Js([i(t,"#7a3b2a"),i(r,"#f6efdc")]),Hr.userData.shared=!0,bi=new ne.MeshLambertMaterial({vertexColors:!0}),bi.userData.shared=!0}let e=new ne.Mesh(Hr,bi);return e.name="vrm-book",e.userData.shared=!0,e.visible=!1,e.frustumCulled=!1,e}var Li={idle:"Idle",walk:"Walking_A",run:"Running_A",jump:"Jump_Idle",cheer:"Cheer",interact:"Interact",pickup:"PickUp",sit:"Sit_Chair",floor:"Sit_Floor_Idle",no:"Head_No",hit:"Hit_A",use:"Use_Item",wave:"Wave",joy:"Joy_Jump",read:"Read",cast:"Cast",celebrate:"Celebrate",bow:"Bow",nod:"Head_Yes",talk:"Talk",laugh:"Laugh",lecture:"Lecture"},To={happy:{happy:1},surprised:{Surprised:1,aa:.3},sad:{sad:.8},angry:{angry:.7},calm:{relaxed:.6},yawn:{aa:.8,relaxed:.5}},Eo=["happy","Surprised","aa","sad","angry","relaxed"],tl=/^(Cheer|Wave|Joy_Jump|Celebrate|Laugh)$/,Ii=new Map,Ao=["#2a2230","#4a3226","#7a5236","#9c4a32","#d9b46a","#3a4a78","#e8a0b8","#c8ccd8","#2f6b64","#6a3a7a","#e07a3a"],Vi=["#6a4630","#2a2a36","#3a78c8","#3f9a5a","#8a5ac8","#d89a3a","#7a8a96","#2fa3a0"],Po=["#ffffff","#f1dccb","#d9b496","#c49a78","#a87a5c"];function rl(e){let t=e||{};if(t.role==="teacher")return{house:"teacher",robe:t.robe!==!1,hood:!1,scarf:!1,tie:!1,hat:t.hat||!1,glasses:t.glasses||"none",wand:!!t.wand};if(t.outfit==="school")return{house:"school",robe:!1,scarf:!0,tie:!1,hat:!1,glasses:t.glasses||"none",wand:!1};let r=t.robe==="aodai";return{house:t.house||"long",robe:t.robe!==!1,aodai:r,hood:t.robe!==!1&&!r,scarf:t.scarf===!0,tie:t.tie!==!1&&!r,hat:t.hat||!1,glasses:t.glasses||"none",wand:!!t.wand}}var So=new Pe.Quaternion,il=new Pe.Quaternion,nl=new Pe.Vector3(1,0,0);async function Tu(e={},t={}){let r=xi[e.base]?e.base:"victoria",i=t.set||"mobile",n=performance.now(),{vrm:o,tris:s,prims:l}=await Ir(r,i);e.hairStyle&&e.hairStyle!==r&&Si[e.hairStyle]&&await po(o,e.hairStyle,i).catch(T=>console.warn("T\xF3c",T));let a=new Pe.Group;a.name="vrm-"+r,a.add(o.scene);let u=rl(e);(wi(o,"neck")&&!u.scarf||xi[r].gender==="f"&&e.tie!==!0)&&(u.tie=!1);let c=T=>(st[T]||st.long).bow;if(Vr(o,{hair:e.hair,eye:e.eye,skin:Po[e.skin|0],bow:c(u.house)}),u.robe&&!wi(o,"bottoms")){let T=o.humanoid.getRawBoneNode("hips").getWorldPosition(new Pe.Vector3).y;so(o,"tops",T+.05),u.closed=!0}let d=ho(o,a,u);u.scarf&&Ri(o,["neck"]),u.aodai&&Ri(o,["bottoms","neck"]);let f=Math.max(d.headTop,1.2),p=t.height||f;a.userData.k=p/f,o.scene.scale.setScalar(1),a.scale.setScalar(1);let{clips:v,statics:y}=await _o(o,r+i);for(let[T,ee]of y)T.quaternion.copy(ee);{let T=o.meta.metaVersion==="0"?-1:1,ee=new Pe.Vector3(0,0,1),X=new Pe.Vector3(1,0,0);for(let[$,pe]of[["left",-1],["right",1]])for(let Ce of["Index","Middle","Ring","Little","Thumb"])["Proximal","Intermediate","Distal"].forEach((Ie,Ge)=>{let ge=o.humanoid.getNormalizedBoneNode($+Ce+Ie);if(!ge)return;let vt=Ce==="Thumb"?[.25,.35,.3][Ge]:[.7,.85,.6][Ge]*(Ce==="Index"?.85:1);Ce==="Thumb"?ge.quaternion.setFromAxisAngle(X,-vt*.8):ge.quaternion.setFromAxisAngle(ee,pe*vt*T)})}let S=new Pe.Group;S.name="vrm-hero",S.add(a),a.scale.setScalar(p/f),S.updateMatrixWorld(!0),o.springBoneManager&&o.springBoneManager.setInitState();let L=new Pe.AnimationMixer(o.scene),D={};for(let T of v)D[T.name]=L.clipAction(T);let B=r+i;Ii.has(B)||Ii.set(B,wo(o,v.find(T=>T.name==="Idle")));for(let T of Ii.get(B))D[T.name]=L.clipAction(T);for(let[T,ee]of Object.entries({...Li,drive:Li.sit}))!D[T]&&D[ee]&&(D[T]=D[ee]);let h=Di(L,D),H=await Mo(),W=o.humanoid,F={};for(let[T,ee]of[["head","head"],["chest","upperChest"],["handr","rightHand"],["handl","leftHand"],["lowerarmr","rightLowerArm"],["upperlegl","leftUpperLeg"],["upperlegr","rightUpperLeg"]]){let X=W.getRawBoneNode(ee)||W.getRawBoneNode("chest");if(!X)continue;let $=new Pe.Object3D;$.name=T,X.add($);let pe=H.model.getObjectByName(T);pe&&$.quaternion.copy(X.getWorldQuaternion(So).invert().multiply(pe.getWorldQuaternion(il))),F[T]=$}for(let[T,ee]of[["upperlegl","leftUpperLeg"],["upperlegr","rightUpperLeg"]]){let X=F[T],$=W.getRawBoneNode(ee);if(X&&$){let pe=nl.clone().applyQuaternion(X.quaternion);X.rotateX=Ce=>($.rotateOnAxis(pe,Ce),X)}}let k=o.expressionManager,O={vrm:o,model:S,set:Li,height:p,outlines:[...lo(o),...d.outlines],head:W.getRawBoneNode("head"),outlineOn:!0,tris:s+d.tris,prims:l,happyUntil:0,vrmMode:"full",look:{...e,base:r},fit:d,isVrm:!0,loadMs:0,setHouse:T=>{d.setHouse(T),Vr(o,{bow:c(T)})},setLook(T){Vr(o,{hair:T.hair,eye:T.eye,skin:Po[T.skin|0],bow:T.house?c(T.house):null}),T.house&&d.setHouse(T.house),Object.assign(O.look,T)},dispose(){S.removeFromParent(),L.stopAllAction(),o.scene.traverse(T=>{T.isMesh&&!T.geometry.userData.shared&&T.geometry.dispose()});for(let T of d.group)T.geometry.dispose()},feel(T,ee=1.618){O.feelName=To[T]?T:null,O.feelUntil=performance.now()+ee*1e3},eyeAt(T){T?(we.set(T.x,T.y??we.y,T.z),O.eyeOn=!0):O.eyeOn=!1}},Me=Ro(),fe=p/f;a.add(Me),Me.position.set(0,.6*p/fe,.24/fe),Me.rotation.x=-.75,Me.scale.setScalar(1/fe);let he=new Pe.Object3D,we=new Pe.Vector3,de=new Pe.Vector3,Re=new Pe.Vector3;o.lookAt&&(o.lookAt.target=he,o.lookAt.autoUpdate=!0);let Te=Object.fromEntries(Eo.map(T=>[T,0])),Se=[];o.scene.traverse(T=>{T.isMesh&&/EyeHighlight|FaceEyeline/.test([].concat(T.material)[0].name)&&Se.push(T)}),O.setLod=T=>{if(O.vrmMode===T)return;O.vrmMode=T;let ee=T==="full";for(let X of Se)X.visible=ee;d.parts.wand&&(d.parts.wand.visible=ee&&O.wandOn!==!1)},O.setWand=T=>{O.wandOn=!!T,d.setWand(T&&O.vrmMode==="full")};let le=1+Math.random()*3,We=0,ce=0,Oe=0;return O.anim={mixer:L,actions:D,has:T=>!!D[T],get current(){return h.current},play(T,ee=.2,X=!1){let $=h.current,pe=h.play(T,ee,X);return!pe||pe===$||(Me.visible=T==="Read"||T==="read",T==="Cast"||T==="cast"?(O.setWand(!0),O.castWand=!0):O.castWand&&(O.castWand=!1,O.setWand(!!e.wand)),tl.test(pe.getClip().name)&&(O.happyUntil=Math.max(O.happyUntil,performance.now()+pe.getClip().duration*1e3/(pe.timeScale||1)-200))),pe},blend(T,ee,X){let $=h.blend(T,ee,X);return Me.visible&&(Me.visible=!1),O.castWand&&(O.castWand=!1,O.setWand(!!e.wand)),$},update(T){if(L.update(T),We+=T,O.vrmMode==="full"){if(k){let ee=performance.now(),X=ee<(O.feelUntil||0)&&To[O.feelName],$=!X&&ee<O.happyUntil,pe=X||($?{happy:.8}:null),Ce=1-Math.exp(-T*13),Ie=0;for(let ge of Eo)Te[ge]+=((pe&&pe[ge]||0)-Te[ge])*Ce,k.setValue(ge,Te[ge]),(ge==="happy"||ge==="Surprised")&&(Ie=Math.max(Ie,Te[ge]));let Ge=0;if(Ie<.3&&We>le){let ge=(We-le)/.14;ge>=1?(We=0,le=2+Math.random()*3):Ge=1-Math.abs(ge*2-1)}k.setValue("blink",Ge*(1-Ie)),o.lookAt&&(O.head.getWorldPosition(de),O.eyeOn||(Re.set(0,0,3).applyQuaternion(S.getWorldQuaternion(So)),we.copy(de).add(Re)),he.position.lerp(we,1-Math.exp(-T*8)))}if(Oi.isMobile&&o.springBoneManager){if(o.humanoid.update(),o.lookAt&&o.lookAt.update(T),o.expressionManager&&o.expressionManager.update(),o.nodeConstraintManager&&o.nodeConstraintManager.update(),ce+=T,(Oe^=1)===0&&(o.springBoneManager.update(ce),ce=0),o.materials)for(let ee of o.materials)ee.update&&ee.update(T)}else o.update(T)}else o.humanoid.update(),k&&k.getValue("blink")&&(k.setValue("blink",0),k.update())}},O.anim.play("Idle",0),O.anim.update(0),O.loadMs=Math.round(performance.now()-n),O}var bo="island.avatar",ol=e=>{let t=7;for(let r of String(e))t=t*31+r.charCodeAt(0)>>>0;return t};function Ci(e="student-male-a"){let t=/female/.test(e),r=ol(e);return{base:t?["victoria","vivi","shino"][r%3]:"hair-m",hair:Ao[r%4],eye:Vi[r%Vi.length],skin:r%3,glasses:r%5===0?"round":"none",hat:!1,scarf:!1,house:"long",mode:"vrm",hairStyle:null}}function Su(e){let t=e.account&&e.account.avatar;if(t)return{...Ci(e.heroKind),...t};try{let r=JSON.parse(localStorage.getItem(bo)||"null");if(r){let i={...Ci(e.heroKind),...r};return i.base==="shibu"&&(i.base="vivi"),i}}catch{}return Ci(e.heroKind)}function Au(e,t){try{localStorage.setItem(bo,JSON.stringify(t))}catch{}e.account&&e.account.profile&&e.account.setAvatar(t)}var bu=(e,t)=>e.account&&e.account.house||t.house||"long";function Lu(){let e=new URLSearchParams(location.search);if(e.has("novrm"))return!0;if(e.has("vrm"))return e.get("vrm")==="0";if(e.has("low"))return!0;let t=navigator.deviceMemory,r=navigator.hardwareConcurrency;return t&&t<=2||r&&r<=2}export{xi as a,ru as b,st as c,Si as d,Ao as e,Vi as f,Tu as g,Su as h,Au as i,bu as j,Lu as k};
/*! (c) 2019-2026 pixiv Inc. - https://github.com/pixiv/three-vrm/blob/release/LICENSE */
/*!
 * @pixiv/three-vrm-core v3.5.5
 * The implementation of core features of VRM, for @pixiv/three-vrm
 *
 * Copyright (c) 2019-2026 pixiv Inc.
 * @pixiv/three-vrm-core is distributed under MIT License
 * https://github.com/pixiv/three-vrm/blob/release/LICENSE
 */
/*!
 * @pixiv/three-vrm-materials-mtoon v3.5.5
 * MToon (toon material) module for @pixiv/three-vrm
 *
 * Copyright (c) 2019-2026 pixiv Inc.
 * @pixiv/three-vrm-materials-mtoon is distributed under MIT License
 * https://github.com/pixiv/three-vrm/blob/release/LICENSE
 */
/*!
 * @pixiv/three-vrm-materials-hdr-emissive-multiplier v3.5.5
 * Support VRMC_hdr_emissiveMultiplier for @pixiv/three-vrm
 *
 * Copyright (c) 2019-2026 pixiv Inc.
 * @pixiv/three-vrm-materials-hdr-emissive-multiplier is distributed under MIT License
 * https://github.com/pixiv/three-vrm/blob/release/LICENSE
 */
/*!
 * @pixiv/three-vrm-materials-v0compat v3.5.5
 * VRM0.0 materials compatibility layer plugin for @pixiv/three-vrm
 *
 * Copyright (c) 2019-2026 pixiv Inc.
 * @pixiv/three-vrm-materials-v0compat is distributed under MIT License
 * https://github.com/pixiv/three-vrm/blob/release/LICENSE
 */
/*!
 * @pixiv/three-vrm-node-constraint v3.5.5
 * Node constraint module for @pixiv/three-vrm
 *
 * Copyright (c) 2019-2026 pixiv Inc.
 * @pixiv/three-vrm-node-constraint is distributed under MIT License
 * https://github.com/pixiv/three-vrm/blob/release/LICENSE
 */
/*!
 * @pixiv/three-vrm-springbone v3.5.5
 * Spring bone module for @pixiv/three-vrm
 *
 * Copyright (c) 2019-2026 pixiv Inc.
 * @pixiv/three-vrm-springbone is distributed under MIT License
 * https://github.com/pixiv/three-vrm/blob/release/LICENSE
 */
