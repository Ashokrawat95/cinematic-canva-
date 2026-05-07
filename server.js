const express = require('express');
const app = express();
const port = 3000;

// Serve static files
app.use(express.static('.'));

// Proxy for movie search API
app.get('/search', async (req, res) => {
  const query = req.query.q;
  const v = req.query.v || 1;
  try {
    const response = await fetch(`https://imdb.iamidiotareyoutoo.com/search?q=${encodeURIComponent(query)}&v=${v}`);
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Error fetching from external API:', error);
    res.status(500).json({ error: 'Failed to fetch movie data' });
  }
});

// Proxy for OMDB API
app.get('/omdb', async (req, res) => {
  const i = req.query.i;
  const apikey = req.query.apikey;
  try {
    const response = await fetch(`https://www.omdbapi.com/?i=${i}&apikey=${apikey}`);
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Error fetching from OMDB:', error);
    res.status(500).json({ error: 'Failed to fetch rating data' });
  }
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});