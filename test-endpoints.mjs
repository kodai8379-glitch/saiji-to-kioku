const paths = ['/', '/sources', '/customs/choga', '/customs/maffzukan20-29-0185'];

async function test() {
  for (const p of paths) {
    try {
      const r = await fetch('http://localhost:3000' + p);
      console.log(p, '->', r.status);
    } catch(e) {
      console.log(p, '->', e.message);
    }
  }
}
test();