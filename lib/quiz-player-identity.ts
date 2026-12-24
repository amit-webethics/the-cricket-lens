export const PLAYER_ID_KEY='criclens-quiz-player-v1';
export const PLAYER_NAME_KEY='criclens-quiz-display-name-v1';
// Persist only after a player explicitly opts in to public rankings.
export function getOrCreatePlayerId(storage:Pick<Storage,'getItem'|'setItem'>,random:()=>Uint8Array){
 const existing=storage.getItem(PLAYER_ID_KEY);
 if(existing&&/^[a-f0-9]{64}$/.test(existing))return existing;
 const bytes=random();
 if(bytes.length!==32)throw new Error('Unable to create a player identifier');
 const id=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 storage.setItem(PLAYER_ID_KEY,id);
 if(storage.getItem(PLAYER_ID_KEY)!==id)throw new Error('Enable browser storage to save your rankings.');
 return id;
}
