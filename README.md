# Holiday Calendar — HyperDart Component

> A dynamic, interactive holiday calendar component built for HyperDart, providing public holiday information for different countries and years through the Nager.Date API.

---

## Overview

**Holiday Calendar** is a HyperDart component that allows users to discover public holidays for different countries and years directly from the HyperDart search experience.

The component combines a React-based frontend with an Express backend running on Cloudflare Workers. It dynamically retrieves holiday information from the Nager.Date API and presents the results through a modern, responsive interface.

Instead of hardcoding holiday information, the component determines the requested country and year from search data and fetches the corresponding information from the API.

---

## Features

- 🌍 **Multi-country holiday support**
  - Supports different countries using ISO country codes.
  - Country selection can be changed directly from the component.

- 📅 **Dynamic year selection**
  - Select the year for which holiday information is required.
  - The component can also extract a year from the search query.

- 🔎 **Search-aware component**
  - Uses HyperDart `searchData` to detect country and query information.
  - Example:
    ```
    Public holidays in United States 2026
    ```

- 🌐 **Nager.Date API integration**
  - Retrieves real holiday data dynamically.
  - No holiday dataset is hardcoded into the application.

- 🎨 **Modern UI**
  - Dark blue and black visual theme.
  - Light-blue accent elements.
  - Responsive holiday cards.
  - Hover effects and visual feedback.
  - Clean typography and spacing.

- 🖼️ **Visual holiday cards**
  - Holidays can be presented with contextual imagery.
  - Each holiday is displayed as an individual interactive card.

- 📊 **Holiday statistics**
  - Total holidays.
  - Public holidays.
  - National holidays.

- 🔍 **Holiday filtering**
  - Search/filter holidays by name.

- ⚡ **Fast development workflow**
  - Vite-powered React frontend.
  - Wrangler-powered Cloudflare Workers backend.

- 🛡️ **CORS handling**
  - Configured allowed origins for local and deployed environments.

---

## Architecture

```text
                    HyperDart Search
                           │
                           │ searchData
                           ▼
                ┌─────────────────────┐
                │   React Component   │
                │   NewComponent.jsx  │
                └──────────┬──────────┘
                           │
                 Country + Year
                           │
                           ▼
                ┌─────────────────────┐
                │   Express Backend   │
                │   Cloudflare Worker │
                └──────────┬──────────┘
                           │
                    HTTPS request
                           │
                           ▼
                ┌─────────────────────┐
                │    Nager.Date API   │
                └──────────┬──────────┘
                           │
                     Holiday JSON
                           │
                           ▼
                ┌─────────────────────┐
                │  Holiday Calendar   │
                │    React UI         │
                └─────────────────────┘
