let firebase;
async function request(path,options){const r=await fetch(path,options);const data=await r.json();if(!r.ok)throw Error(data.error||'Request failed');return data}
export const api=request;
export async function connect(){
 if(!/\.(web\.app|firebaseapp\.com)$/.test(location.hostname))return;
 const cfg=await request('/__/firebase/init.json'),base='https://www.gstatic.com/firebasejs/12.19.0/firebase-';
 const [a,h,d,s]=await Promise.all(['app','auth','firestore','storage'].map(n=>import(base+n+'.js')));
 const app=a.initializeApp(cfg),auth=h.getAuth(app);await auth.authStateReady();if(!auth.currentUser)await h.signInAnonymously(auth);
 firebase={h,d,s,auth,db:d.getFirestore(app),storage:s.getStorage(app)}
}
export function account(){return firebase?.auth.currentUser}
export async function sign(method,email,password){const {h,auth}=firebase;const guest=auth.currentUser?.isAnonymous;
 if(method==='google'){const provider=new h.GoogleAuthProvider();try{await (guest?h.linkWithPopup(auth.currentUser,provider):h.signInWithPopup(auth,provider))}catch(e){if(e.code!=='auth/credential-already-in-use')throw e;await h.signInWithCredential(auth,h.GoogleAuthProvider.credentialFromError(e))}}
 else if(method==='register'){await (guest?h.linkWithCredential(auth.currentUser,h.EmailAuthProvider.credential(email,password)):h.createUserWithEmailAndPassword(auth,email,password))}
 else if(method==='logout'){await h.signOut(auth);await h.signInAnonymously(auth)}
 else await h.signInWithEmailAndPassword(auth,email,password);location.reload()
}
export async function library(){if(!firebase)return request('/api/library');const {d,db,auth}=firebase;const groups=await Promise.all(['history','comparisons','saved','cards'].map(async kind=>{const snap=await d.getDocs(d.collection(db,'users',auth.currentUser.uid,kind));return snap.docs.map(o=>({...JSON.parse(o.data().payload),id:o.id,kind}))}));return groups.flat().sort((a,b)=>b.time-a.time)}
export async function persist(kind,r,remove=false){if(!firebase)return request('/api/library/'+kind+'/'+r.id,{method:remove?'DELETE':'PUT',body:remove?undefined:JSON.stringify(r)});const {d,db,auth}=firebase,doc=d.doc(db,'users',auth.currentUser.uid,kind,r.id);return remove?d.deleteDoc(doc):d.setDoc(doc,{payload:JSON.stringify(r)})}
export async function asset(kind,id,blob){if(!firebase)return request('/api/assets/'+kind+'/'+id,{method:'PUT',body:blob});const {s,storage,auth}=firebase;return s.uploadBytes(s.ref(storage,'users/'+auth.currentUser.uid+'/'+kind+'/'+id),blob)}
