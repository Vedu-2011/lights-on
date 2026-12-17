import { groupByCounty, type AlertOccurrence, type AlertsResponse } from "./index";

export type HistoricalAlert = AlertOccurrence & { starts: string };

export type StormReplay = AlertsResponse & {
  id: string;
  title: string;
  steps: AlertsResponse[];
};

const sixHours = 6 * 60 * 60 * 1000;

export function buildReplay(
  id: string, title: string, start: string, end: string, alerts: HistoricalAlert[],
): StormReplay {
  const steps: AlertsResponse[] = [];
  for (let time = Date.parse(start); time < Date.parse(end); time += sixHours) {
    const asOf = new Date(time).toISOString();
    steps.push({
      asOf,
      source: "snapshot",
      counties: groupByCounty(alerts.filter(({ starts, expires }) => starts <= asOf && asOf < expires)),
    });
  }
  return {
    id, title, asOf: end, source: "snapshot",
    counties: groupByCounty(alerts.filter(({ starts, expires }) => starts < end && start < expires)),
    steps,
  };
}
