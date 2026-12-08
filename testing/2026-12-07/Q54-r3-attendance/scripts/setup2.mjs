import {addStudent} from './h.mjs';
export default async function({getPage,L,log}){
  const page=await getPage('coach'); let i=0;
  for(const n of ['Ria Test','Aarav Test','Kiara Test','Dev Test','Meera Test','Riya Kapoor Test']){ i++;
    await addStudent(page,n,{phone:'+91 90000 540'+String(10+i)});
    log(n+': '+(await L.text(page,600)).split('\n').filter(l=>/saved|error|could not|already|Please|required/i.test(l)).join(' / '));
  }
  await L.shot(page,'setup','students');
}
