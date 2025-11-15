# 📅 ICS Calendar API

This project exposes an HTTP API that loads multiple ICS (iCalendar) feeds, merges their events, filters them by date, and returns a simplified event list.

The API uses ical.js, supports recurring events, and loads calendar definitions from a JSON config file provided via Docker or local execution.

## 🚀 Features

* Load multiple ICS calendars from a JSON configuration file
* Returns one unified list of events
* Supports recurrence (RRULE) via ical.js
* Accepts optional from and to parameters
* Automatic fallback date window
* Simple output:
    * summary
    * start
    * end
    * calendarName

## 📦 Running Locally (No Docker)

1. Install dependencies

```sh
npm ci
```

2. Create your calendars.json
```json
[
  {
    "calendarName": "devpr",
    "url": "https://example.com/devpr.ics"
  },
  {
    "calendarName": "meetups",
    "url": "https://example.com/meetups.ics"
  }
]
```

3. Run the server
`CALENDARS_CONFIG_PATH=./calendars.json node index.js`

## 🌐 API Usage
```
GET /events
```

Optional query parameters:  
`?from=YYYY-MM-DD`  
`?to=YYYY-MM-DD`  

Concise rules:
* If from is missing → first day of the current month
* If to is missing → last day of the current month
* After determining both dates:
    * from is extended 7 days earlier
    * to is extended 7 days later

Example:
`/events?from=2025-01-01&to=2025-01-31`

## 🐳 Docker

1. Build the image  
`docker build -t ics-calendar-api:latest .`

2. Run using Docker (with external config file)
```sh
docker run \
  -p 3000:3000 \
  -e CALENDARS_CONFIG_PATH=/config/calendar-config.json \
  -v $(pwd)/calendar-config.json:/config/calendar-config.json:ro \
  byivo/ical-to-json-saas:latest
```

## 🐳 Docker Compose
`docker-compose.yml` example:

```yaml
version: "3.9"

services:
  calendars-api:
    image: byivo/ical-to-json-saas
    container_name: ical-to-json-saas
    ports:
      - "3000:3000"
    environment:
      CALENDARS_CONFIG_PATH: /config/calendar-config.json.json
    volumes:
      - ./calendar-config.json:/config/calendar-config.json:ro
```

Run:
`docker compose up -d`

## 📁 File Structure
```
/
├── index.js
├── package.json
├── package-lock.json
├── Dockerfile
├── calendar-config.json (optional local file)
└── README.md
```

## 📜 Environment Variables
Variable	            Description
`CALENDARS_CONFIG_PATH`	Absolute path to your calendars.json file

## 🔎 Example Output
```json
{
  "from": "2025-01-01T00:00:00.000Z",
  "to": "2025-01-31T23:59:59.999Z",
  "total_calendars": 2,
  "total_events": 5,
  "events": [
    {
      "summary": "Meetup DevPR",
      "start": "2025-01-12T14:00:00.000Z",
      "end": "2025-01-12T15:00:00.000Z",
      "calendarName": "devpr"
    }
  ]
  ```