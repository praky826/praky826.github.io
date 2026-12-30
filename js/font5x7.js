// 5x7 column font for big lettering. One byte per column, LSB is the top row.
const G = {
A:'7E1111117E',B:'7F49494936',C:'3E41414122',D:'7F4141413E',E:'7F49494941',F:'7F09090901',G:'3E4149497A',
H:'7F0808087F',I:'00417F4100',J:'2040413F01',K:'7F08142241',L:'7F40404040',M:'7F020C027F',N:'7F0408107F',
O:'3E4141413E',P:'7F09090906',Q:'3E4151215E',R:'7F09192946',S:'2649494932',T:'01017F0101',U:'3F4040403F',
V:'1F2040201F',W:'7F2018207F',X:'6314081463',Y:'0304780403',Z:'6151494543',0:'3E5149453E',1:'00427F4000',
2:'4261514946',3:'2141454B31',4:'1814127F10',5:'2745454539',6:'3C4A494930',7:'0171090503',8:'3649494936',
9:'064949291E','-':'0808080808','.':'0060600000','!':'00005F0000','?':'0201510906',"'":'0005030000',' ':'0000000000'
};
/** Returns 7 rows of booleans for a word. */
export function bitmap(text) {
  const rows = Array.from({ length: 7 }, () => []);
  [...text.toUpperCase()].forEach((ch, i, all) => {
    const hex = G[ch] || G['?'];
    for (let c = 0; c < 5; c++) {
      const b = parseInt(hex.substr(c * 2, 2), 16);
      for (let r = 0; r < 7; r++) rows[r].push(!!(b >> r & 1));
    }
    if (i < all.length - 1) rows.forEach(r => r.push(false));
  });
  return rows;
}
