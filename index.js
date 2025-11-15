import express from "express";
import fs from "fs";
import ICAL from "ical.js";

const app = express();
const PORT = process.env.PORT || 3000;

const CONFIG_PATH = process.env.CALENDARS_CONFIG_PATH;

if (!CONFIG_PATH) {
  console.error("Missing CALENDARS_CONFIG_PATH env");
  process.exit(1);
}

if (!fs.existsSync(CONFIG_PATH)) {
  console.error("Config file not found:", CONFIG_PATH);
  process.exit(1);
}

const ICS_CALENDARS = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));

if (!Array.isArray(ICS_CALENDARS) || ICS_CALENDARS.length === 0) {
  console.error("Config JSON must be a non-empty array");
  process.exit(1);
}

ICS_CALENDARS.forEach(cal => {
  console.log(`Calendário ${cal.calendarName} encontrado`);
});

async function getICS(url) {
  const res = await fetch(url);
  const text = await res.text();
  const jcalData = ICAL.parse(text);
  return new ICAL.Component(jcalData);
}

function occursBetween(event, from, to) {
  if (event.isRecurring()) {
    const iterator = event.iterator(event.startDate);
    let next;
    while ((next = iterator.next())) {
      const d = next.toJSDate();
      if (d >= from && d <= to) return true;
      if (d > to) break;
    }
    return false;
  }

  const start = event.startDate.toJSDate();
  const end = event.endDate.toJSDate();

  return (
    (start >= from && start <= to) ||
    (end >= from && end <= to) ||
    (start <= from && end >= to)
  );
}

async function getEventsBetween(url, from, to) {
  const comp = await getICS(url);
  const vevents = comp.getAllSubcomponents("vevent");
  const events = [];

  for (const v of vevents) {
    const e = new ICAL.Event(v);

    if (occursBetween(e, from, to)) {
      events.push({
        summary: e.summary,
        start: e.startDate.toJSDate(),
        end: e.endDate.toJSDate()
      });
    }
  }

  return events;
}

function getFallbackDates(fromParam, toParam) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  const fallbackFrom = new Date(year, month, 1, 0, 0, 0, 0);
  const fallbackTo = new Date(year, month + 1, 0, 23, 59, 59, 999);

  const fromDate = fromParam ? new Date(fromParam) : fallbackFrom;
  const toDate = toParam ? new Date(toParam) : fallbackTo;

  fromDate.setDate(fromDate.getDate() - 7);
  toDate.setDate(toDate.getDate() + 7);

  return { fromDate, toDate };
}

app.get("/events", async (req, res) => {
  const { from: fromParam, to: toParam } = req.query;

  const { fromDate, toDate } = getFallbackDates(fromParam, toParam);

  const results = await Promise.allSettled(
    ICS_CALENDARS.map(async cal => {
      const events = await getEventsBetween(cal.url, fromDate, toDate);
      console.log(`Em calendário ${cal.calendarName} encontrou ${events.length} eventos no período`);
      return events.map(ev => ({
        ...ev,
        calendarName: cal.calendarName
      }));
    })
  );

  const allEvents = results
    .filter(r => r.status === "fulfilled")
    .flatMap(r => r.value)
    .sort((a, b) => a.start - b.start);

  res.json({
    from: fromDate.toISOString(),
    to: toDate.toISOString(),
    total_calendars: ICS_CALENDARS.length,
    total_events: allEvents.length,
    events: allEvents
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
