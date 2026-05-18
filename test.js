const fs = require('fs');
fetch('http://localhost:5000/api/cars/recommend', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ query: 'I need a car for Bangalore traffic' })
})
.then(async r => {
  const text = await r.text();
  fs.writeFileSync('d:/Car-Rental/log.txt', text);
  console.log('Done writing error dump');
})
.catch(console.error);
