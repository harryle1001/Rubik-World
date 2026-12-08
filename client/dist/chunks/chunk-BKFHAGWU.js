var l=null;function t(){return l||(l=fetch("/js/island/data/quiz-bank.json").then(n=>n.ok?n.json():null).catch(()=>null))}export{t as a};
