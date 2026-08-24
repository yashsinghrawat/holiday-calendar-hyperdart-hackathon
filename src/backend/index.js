import express from 'express'
import cors from 'cors'
import { httpServerHandler } from 'cloudflare:node';
import { env } from 'cloudflare:workers';

// Create Express app
const app = express();

// Middleware: JSON body parsing
app.use(express.json())


const devDomain = env.DEV_DOMAIN
const stagingDomain = env.STAGING_DOMAIN
const prodDomain = env.PROD_DOMAIN



// Middleware: CORS
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  // If your frontend runs on a different local port (e.g. 5174),
  // add it here like: 'http://localhost:5174'

  // DEV_DOMAIN and PROD_DOMAIN are injected via Cloudflare env vars.
  // These values are available at runtime once your component is
  // published and approved. Do NOT remove them — they are required
  // for deployed environments to work correctly.
  devDomain,
  stagingDomain,
  prodDomain
].filter(Boolean)

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true)
    } else {
      callback(new Error('Not allowed by CORS'))
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
}))


// Placeholder for DB access
const getDB = () => env.DB

// In order to use table, it shoule be created using
// wrangler d1 execute my-db --local --command "CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE);"
// Here my-db refers to the database name defined in wrangler.jsonc
// The create table command should also be part of schema.jsonc in order to create tables remotely

// Holiday Calendar API
// Holiday Calendar API
// Holiday Calendar API
// Get available countries
app.get('/api/countries', async (req, res) => {
  try {
    const response = await fetch(
      'https://date.nager.at/api/v3/AvailableCountries'
    )

    if (!response.ok) {
      throw new Error(`Nager returned ${response.status}`)
    }

    const countries = await response.json()

    res.json(countries)
  } catch (error) {
    console.error('Countries API error:', error)

    res.status(500).json({
      error: 'Unable to retrieve countries'
    })
  }
})
app.get('/api/holidays', async (req, res) => {
  const { country, year } = req.query

  if (!country || !year) {
    return res.status(400).json({
      error: 'country and year are required'
    })
  }

  try {
    const countryCode = String(country).toUpperCase()
    const requestedYear = String(year)

    // Required Nager.Date v4 endpoint
    const v4Url =
      `https://date.nager.at/api/v4/Holidays/${countryCode}/${requestedYear}`

    let response = await fetch(v4Url)

    console.log('Nager v4 status:', response.status)

    // Nager can return 204 with no JSON body.
    // Use the v3 endpoint as a fallback for local development.
    if (response.status === 204) {
      console.log('v4 returned 204 — using v3 fallback')

      const v3Url =
        `https://date.nager.at/api/v3/PublicHolidays/${requestedYear}/${countryCode}`

      response = await fetch(v3Url)

      console.log('Nager v3 status:', response.status)
    }

    if (!response.ok) {
      return res.status(response.status).json({
        error: `Nager API returned HTTP ${response.status}`
      })
    }

    const text = await response.text()

    // Protect against another empty response.
    if (!text.trim()) {
      return res.json([])
    }

    const holidays = JSON.parse(text)

    res.json(holidays)

  } catch (error) {
    console.error('Holiday API error:', error)

    res.status(500).json({
      error: 'Unable to retrieve holiday information'
    })
  }
})

// Route: Basic Test
app.get('/api/message', (req, res) => {
  const db = getDB();
  console.log('db', db)
  res.json({ message: 'Hello from Express on Workers!' })
})

// Route: Dynamic Hello
app.get('/api/hello/:name', (req, res) => {
  const environment = global.ENVIRONMENT || 'unknown'
  res.json({ message: `Hello, ${req.params.name} ${environment}` })
})



// Route: Insert Data into D1
// app.post('/api/users', async (req, res) => {
//   console.log('reqq', req.body)
//   const { name, email } = req.body

//   if (!name || !email) {
//     return res.status(400).json({ error: 'Name and email are required' })
//   }

//   try {
//     const db = getDB();
//     console.log('db', db)
//     await db.prepare('INSERT INTO users (name, email) VALUES (?, ?)')
//       .bind(name, email)
//       .run()

//     res.status(201).json({ success: true, message: 'User added successfully' })
//   } catch (err) {
//     res.status(500).json({ error: 'Database error', details: err.message })
//   }
// })

// Route: Fetch All Users
// app.get('/api/users', async (req, res) => {
//   try {
//     const db = getDB()
//     const { results } = await db.prepare('SELECT * FROM users').all()
//     res.json(results)
//   } catch (err) {
//     res.status(500).json({ error: 'Database error', details: err.message })
//   }
// })

app.listen(3000)
export default httpServerHandler({ port: 3000 })
