import { z } from "zod";

const CCN_PATTERN = /^[0-9A-Z]{6}$/;
const FIPS_PATTERN = /^\d{5}$/;

// ---- What we read from api.weather.gov (only the fields we use) ----

export const NwsPointSchema = z.object({
  properties: z.object({
    gridId: z.string().min(1),
    gridX: z.number().int(),
    gridY: z.number().int(),
    forecast: z.string().url(),
    forecastHourly: z.string().url(),
    timeZone: z.string().min(1),
  }),
});

const NwsPeriodSchema = z.object({
  name: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  isDaytime: z.boolean(),
  temperature: z.number(),
  temperatureUnit: z.string(),
  shortForecast: z.string(),
  detailedForecast: z.string(),
});
export type NwsPeriod = z.infer<typeof NwsPeriodSchema>;

export const NwsForecastSchema = z.object({
  properties: z.object({
    updateTime: z.string(),
    periods: z.array(NwsPeriodSchema).min(1),
  }),
});
export type NwsForecast = z.infer<typeof NwsForecastSchema>;

// ---- What /api/forecast returns ----

/** Tonight at one NWS grid point (2.5 km square). Temperatures are °F. */
export const TonightSchema = z.object({
  grid: z.string().regex(/^[A-Z]{3}\/\d+,\d+$/),
  periodName: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  low: z.number(),
  /** Only when the NWS text names a wind chill ("Wind chill values as low as -4"). */
  windChill: z.number().nullable(),
  shortForecast: z.string(),
  detailedForecast: z.string(),
  /** Coldest hour tonight from the hourly forecast; null if the hourly call failed. */
  coldestHour: z.object({ temp: z.number(), time: z.string() }).nullable(),
  /** When NWS last updated this forecast (updateTime). */
  issued: z.string(),
  timeZone: z.string(),
});
export type Tonight = z.infer<typeof TonightSchema>;

/** "home" = forecast at the building's own location. "area" = shared with nearby homes in the county.
 *  "county" = the home had no coordinates, so the middle of the county's other homes was used. */
export const PrecisionSchema = z.enum(["home", "area", "county"]);
export type Precision = z.infer<typeof PrecisionSchema>;

export const HomeForecastResponseSchema = z.object({
  kind: z.literal("home"),
  ccn: z.string().regex(CCN_PATTERN),
  status: z.enum(["ok", "unavailable"]),
  precision: PrecisionSchema.nullable(),
  forecast: TonightSchema.nullable(),
  fetchedAt: z.string(),
});
export type HomeForecastResponse = z.infer<typeof HomeForecastResponseSchema>;

export const CountyForecastResponseSchema = z.object({
  kind: z.literal("county"),
  fips: z.string().regex(FIPS_PATTERN),
  status: z.enum(["ok", "partial", "unavailable"]),
  /** One entry per NWS grid point asked for. */
  areas: z.array(
    z.object({
      forecast: TonightSchema,
      homes: z.array(z.string().regex(CCN_PATTERN)),
    }),
  ),
  /** Range across the areas; null when nothing came back. */
  summary: z
    .object({
      lowMin: z.number(),
      lowMax: z.number(),
      windChillMin: z.number().nullable(),
      issued: z.string(),
      timeZone: z.string(),
    })
    .nullable(),
  homesTotal: z.number().int().nonnegative(),
  homesCovered: z.number().int().nonnegative(),
  fetchedAt: z.string(),
});
export type CountyForecastResponse = z.infer<typeof CountyForecastResponseSchema>;

export const ForecastResponseSchema = z.discriminatedUnion("kind", [
  HomeForecastResponseSchema,
  CountyForecastResponseSchema,
]);
export type ForecastResponse = z.infer<typeof ForecastResponseSchema>;
