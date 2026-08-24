import React, { useEffect, useMemo, useState } from "react";

import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
} from "@mui/material";


// ============================================================
// HOLIDAY CALENDAR
// React + Vite + HyperDart + Wrangler + Nager.Date
//
// IMPORTANT:
// Country detection is now dynamic.
// It is NOT restricted to the old 15-country list.
// ============================================================


// ============================================================
// FALLBACK COUNTRIES
// Used only if Intl region data is unavailable.
// ============================================================

const FALLBACK_COUNTRIES = [
  { code: "US", name: "United States" },
  { code: "CA", name: "Canada" },
  { code: "GB", name: "United Kingdom" },
  { code: "AU", name: "Australia" },
  { code: "DE", name: "Germany" },
  { code: "FR", name: "France" },
  { code: "IT", name: "Italy" },
  { code: "ES", name: "Spain" },
  { code: "JP", name: "Japan" },
  { code: "BR", name: "Brazil" },
  { code: "MX", name: "Mexico" },
  { code: "SG", name: "Singapore" },
  { code: "AE", name: "United Arab Emirates" },
  { code: "NZ", name: "New Zealand" },
  { code: "ZA", name: "South Africa" },
  { code: "IN", name: "India" },
  { code: "CN", name: "China" },
  { code: "AR", name: "Argentina" },
  { code: "AT", name: "Austria" },
  { code: "BE", name: "Belgium" },
  { code: "CH", name: "Switzerland" },
  { code: "NL", name: "Netherlands" },
  { code: "PT", name: "Portugal" },
  { code: "SE", name: "Sweden" },
  { code: "NO", name: "Norway" },
  { code: "DK", name: "Denmark" },
  { code: "FI", name: "Finland" },
  { code: "IE", name: "Ireland" },
  { code: "PL", name: "Poland" },
  { code: "CZ", name: "Czechia" },
  { code: "HU", name: "Hungary" },
  { code: "RO", name: "Romania" },
  { code: "GR", name: "Greece" },
  { code: "TR", name: "Turkey" },
  { code: "IL", name: "Israel" },
  { code: "KR", name: "South Korea" },
  { code: "TH", name: "Thailand" },
  { code: "ID", name: "Indonesia" },
  { code: "MY", name: "Malaysia" },
  { code: "PH", name: "Philippines" },
  { code: "VN", name: "Vietnam" },
];


// ============================================================
// BUILD COUNTRY LIST DYNAMICALLY
//
// Intl.supportedValuesOf("region") provides ISO region codes.
// This means the dropdown is no longer restricted to 15 countries.
// ============================================================

function buildCountryList() {
  try {
    if (
      typeof Intl !== "undefined" &&
      typeof Intl.supportedValuesOf === "function"
    ) {
      const regionCodes =
        Intl.supportedValuesOf("region")
          .filter((code) =>
            /^[A-Z]{2}$/.test(code)
          );

      const displayNames =
        new Intl.DisplayNames(
          ["en"],
          {
            type: "region",
          }
        );

      const generated =
        regionCodes
          .map((code) => {
            let name = code;

            try {
              name =
                displayNames.of(code) || code;
            } catch {
              name = code;
            }

            return {
              code,
              name,
            };
          })
          .filter(
            (item) =>
              item.name &&
              item.name !== item.code
          );

      if (generated.length > 100) {
        return generated.sort(
          (a, b) =>
            a.name.localeCompare(
              b.name
            )
        );
      }
    }
  } catch (error) {
    console.warn(
      "[Holiday Calendar] Could not build dynamic country list:",
      error
    );
  }

  return FALLBACK_COUNTRIES;
}


const COUNTRIES =
  buildCountryList();


// ============================================================
// COUNTRY ALIASES
// ============================================================

const COUNTRY_ALIASES = {
  usa: "US",
  "u.s.a.": "US",
  "u.s.": "US",
  america: "US",
  "united states of america": "US",

  uk: "GB",
  "u.k.": "GB",
  britain: "GB",
  "great britain": "GB",
  "united kingdom": "GB",

  "south korea": "KR",
  korea: "KR",
  "republic of korea": "KR",

  russia: "RU",
  "russian federation": "RU",

  turkey: "TR",
  türkiye: "TR",

  czech: "CZ",
  "czech republic": "CZ",
  czechia: "CZ",

  uae: "AE",
  "u.a.e.": "AE",

  holland: "NL",

  iran: "IR",
  "islamic republic of iran": "IR",

  vietnam: "VN",

  bolivia: "BO",

  venezuela: "VE",

  tanzania: "TZ",

  syria: "SY",

  taiwan: "TW",

  palestine: "PS",
};


// ============================================================
// NORMALIZE TEXT
// ============================================================

function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(
      /[\u0300-\u036f]/g,
      ""
    )
    .toLowerCase()
    .trim()
    .replace(
      /\s+/g,
      " "
    );
}


// ============================================================
// FIND COUNTRY CODE FROM ANY VALUE
//
// Handles:
// "US"
// "United States"
// "USA"
// "public holidays in Canada"
// "show holidays for Argentina 2026"
// etc.
// ============================================================

function resolveCountryCode(
  value
) {
  if (!value) {
    return null;
  }

  const raw =
    String(value);

  const normalized =
    normalizeText(raw);

  if (!normalized) {
    return null;
  }


  // ----------------------------------------------------------
  // Direct ISO code
  // ----------------------------------------------------------

  if (
    /^[A-Z]{2}$/i.test(
      normalized
    )
  ) {
    const code =
      normalized.toUpperCase();

    if (
      COUNTRIES.some(
        (item) =>
          item.code === code
      )
    ) {
      return code;
    }
  }


  // ----------------------------------------------------------
  // Alias
  // ----------------------------------------------------------

  if (
    COUNTRY_ALIASES[
      normalized
    ]
  ) {
    return COUNTRY_ALIASES[
      normalized
    ];
  }


  // ----------------------------------------------------------
  // Exact country name
  // ----------------------------------------------------------

  const exact =
    COUNTRIES.find(
      (item) =>
        normalizeText(
          item.name
        ) === normalized
    );

  if (exact) {
    return exact.code;
  }


  // ----------------------------------------------------------
  // Search inside a complete query
  //
  // Example:
  // "public holidays in argentina 2026"
  // ----------------------------------------------------------

  const aliases =
    Object.keys(
      COUNTRY_ALIASES
    ).sort(
      (a, b) =>
        b.length - a.length
    );

  for (
    const alias of aliases
  ) {
    const escaped =
      alias.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

    const regex =
      new RegExp(
        `(^|\\s)${escaped}(?=\\s|$|[,?.!])`,
        "i"
      );

    if (
      regex.test(
        normalized
      )
    ) {
      return COUNTRY_ALIASES[
        alias
      ];
    }
  }


  // ----------------------------------------------------------
  // Country names inside query
  //
  // Longest names first so:
  // "United States" beats "States"
  // ----------------------------------------------------------

  const sortedCountries =
    [...COUNTRIES].sort(
      (a, b) =>
        b.name.length -
        a.name.length
    );

  for (
    const item of sortedCountries
  ) {
    const name =
      normalizeText(
        item.name
      );

    if (
      normalized === name
    ) {
      return item.code;
    }

    if (
      normalized.includes(
        ` ${name} `
      ) ||
      normalized.startsWith(
        `${name} `
      ) ||
      normalized.endsWith(
        ` ${name}`
      )
    ) {
      return item.code;
    }
  }


  return null;
}


// ============================================================
// YEAR
// ============================================================

const CURRENT_YEAR =
  new Date().getFullYear();

const YEARS =
  Array.from(
    {
      length: 11,
    },
    (_, index) =>
      CURRENT_YEAR -
      5 +
      index
  );


// ============================================================
// HOLIDAY IMAGE DATABASE
// ============================================================

const HOLIDAY_IMAGES = {
  "New Year's Day":
    "https://images.unsplash.com/photo-1485871981521-5b1fd3805eee?auto=format&fit=crop&w=800&q=85",

  "Martin Luther King, Jr. Day":
    "https://images.unsplash.com/photo-1531058020387-3be344556be6?auto=format&fit=crop&w=800&q=85",

  "Martin Luther King Jr. Day":
    "https://images.unsplash.com/photo-1531058020387-3be344556be6?auto=format&fit=crop&w=800&q=85",

  "Presidents Day":
    "https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=800&q=85",

  "Presidents' Day":
    "https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=800&q=85",

  "Memorial Day":
    "https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?auto=format&fit=crop&w=800&q=85",

  "Juneteenth National Independence Day":
    "https://images.unsplash.com/photo-1509099836639-18ba1795216d?auto=format&fit=crop&w=800&q=85",

  "Independence Day":
    "https://images.unsplash.com/photo-1498931299472-2589d3448de8?auto=format&fit=crop&w=800&q=85",

  "Labour Day":
    "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=800&q=85",

  "Labor Day":
    "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=800&q=85",

  "Columbus Day":
    "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=800&q=85",

  "Indigenous Peoples' Day":
    "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=800&q=85",

  "Veterans Day":
    "https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?auto=format&fit=crop&w=800&q=85",

  "Thanksgiving Day":
    "https://images.unsplash.com/photo-1577140917170-285929fb55b7?auto=format&fit=crop&w=800&q=85",

  "Christmas Day":
    "https://images.unsplash.com/photo-1512389142860-9c449e58a543?auto=format&fit=crop&w=800&q=85",

  "Good Friday":
    "https://images.unsplash.com/photo-1507692049790-de58290a4334?auto=format&fit=crop&w=800&q=85",

  "Easter Sunday":
    "https://images.unsplash.com/photo-1527489377706-5bf97e608852?auto=format&fit=crop&w=800&q=85",

  "Easter Monday":
    "https://images.unsplash.com/photo-1527489377706-5bf97e608852?auto=format&fit=crop&w=800&q=85",

  "Canada Day":
    "https://images.unsplash.com/photo-1517935706615-2717063c2225?auto=format&fit=crop&w=800&q=85",

  "Australia Day":
    "https://images.unsplash.com/photo-1523482580672-f109ba8cb9be?auto=format&fit=crop&w=800&q=85",

  "ANZAC Day":
    "https://images.unsplash.com/photo-1532629345422-7515f3d16bb6?auto=format&fit=crop&w=800&q=85",

  "Bastille Day":
    "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=800&q=85",

  "German Unity Day":
    "https://images.unsplash.com/photo-1527866959252-deab85ef7d1b?auto=format&fit=crop&w=800&q=85",

  "National Foundation Day":
    "https://images.unsplash.com/photo-1528360983277-13d401cdc186?auto=format&fit=crop&w=800&q=85",

  "Golden Week":
    "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=800&q=85",
};


// ============================================================
// FALLBACK IMAGE
// ============================================================

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=800&q=85";


// ============================================================
// HOLIDAY IMAGE FUNCTION
// ============================================================

function getHolidayImage(
  holiday
) {
  if (!holiday) {
    return FALLBACK_IMAGE;
  }

  const name =
    holiday.name || "";

  if (
    HOLIDAY_IMAGES[name]
  ) {
    return HOLIDAY_IMAGES[
      name
    ];
  }

  const lowerName =
    name.toLowerCase();


  if (
    lowerName.includes(
      "new year"
    )
  ) {
    return HOLIDAY_IMAGES[
      "New Year's Day"
    ];
  }


  if (
    lowerName.includes(
      "christmas"
    )
  ) {
    return HOLIDAY_IMAGES[
      "Christmas Day"
    ];
  }


  if (
    lowerName.includes(
      "thanksgiving"
    )
  ) {
    return HOLIDAY_IMAGES[
      "Thanksgiving Day"
    ];
  }


  if (
    lowerName.includes(
      "independence"
    )
  ) {
    return HOLIDAY_IMAGES[
      "Independence Day"
    ];
  }


  if (
    lowerName.includes(
      "memorial"
    )
  ) {
    return HOLIDAY_IMAGES[
      "Memorial Day"
    ];
  }


  if (
    lowerName.includes(
      "veteran"
    )
  ) {
    return HOLIDAY_IMAGES[
      "Veterans Day"
    ];
  }


  if (
    lowerName.includes(
      "president"
    )
  ) {
    return HOLIDAY_IMAGES[
      "Presidents Day"
    ];
  }


  if (
    lowerName.includes(
      "martin luther"
    )
  ) {
    return HOLIDAY_IMAGES[
      "Martin Luther King, Jr. Day"
    ];
  }


  if (
    lowerName.includes(
      "easter"
    )
  ) {
    return HOLIDAY_IMAGES[
      "Easter Sunday"
    ];
  }


  if (
    lowerName.includes(
      "good friday"
    )
  ) {
    return HOLIDAY_IMAGES[
      "Good Friday"
    ];
  }


  if (
    lowerName.includes(
      "labour"
    )
  ) {
    return HOLIDAY_IMAGES[
      "Labour Day"
    ];
  }


  if (
    lowerName.includes(
      "labor"
    )
  ) {
    return HOLIDAY_IMAGES[
      "Labor Day"
    ];
  }


  if (
    lowerName.includes(
      "canada"
    )
  ) {
    return HOLIDAY_IMAGES[
      "Canada Day"
    ];
  }


  if (
    lowerName.includes(
      "australia"
    )
  ) {
    return HOLIDAY_IMAGES[
      "Australia Day"
    ];
  }


  if (
    lowerName.includes(
      "anzac"
    )
  ) {
    return HOLIDAY_IMAGES[
      "ANZAC Day"
    ];
  }


  if (
    lowerName.includes(
      "bastille"
    )
  ) {
    return HOLIDAY_IMAGES[
      "Bastille Day"
    ];
  }


  if (
    lowerName.includes(
      "unity"
    )
  ) {
    return HOLIDAY_IMAGES[
      "German Unity Day"
    ];
  }


  if (
    lowerName.includes(
      "foundation"
    )
  ) {
    return HOLIDAY_IMAGES[
      "National Foundation Day"
    ];
  }


  return FALLBACK_IMAGE;
}


// ============================================================
// DATE HELPERS
// ============================================================

function parseDateSafely(
  dateString
) {
  if (!dateString) {
    return null;
  }

  const parts =
    String(dateString).split(
      "-"
    );

  if (
    parts.length !== 3
  ) {
    return null;
  }

  const year =
    Number(parts[0]);

  const month =
    Number(parts[1]);

  const day =
    Number(parts[2]);

  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day)
  ) {
    return null;
  }

  return new Date(
    Date.UTC(
      year,
      month - 1,
      day
    )
  );
}


function getMonth(
  dateString
) {
  const date =
    parseDateSafely(
      dateString
    );

  if (!date) {
    return "---";
  }

  return date
    .toLocaleDateString(
      "en-US",
      {
        month: "short",
        timeZone: "UTC",
      }
    )
    .toUpperCase();
}


function getDay(
  dateString
) {
  const date =
    parseDateSafely(
      dateString
    );

  if (!date) {
    return "--";
  }

  return String(
    date.getUTCDate()
  ).padStart(
    2,
    "0"
  );
}


function getWeekday(
  dateString
) {
  const date =
    parseDateSafely(
      dateString
    );

  if (!date) {
    return "---";
  }

  return date
    .toLocaleDateString(
      "en-US",
      {
        weekday: "short",
        timeZone: "UTC",
      }
    )
    .toUpperCase();
}


function formatDate(
  dateString
) {
  const date =
    parseDateSafely(
      dateString
    );

  if (!date) {
    return (
      dateString ||
      "Unknown date"
    );
  }

  return date.toLocaleDateString(
    "en-US",
    {
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }
  );
}


// ============================================================
// MAIN COMPONENT
// ============================================================

function NewComponent(
  props
) {

  // ==========================================================
  // SEARCH DATA FROM HYPERDART
  // ==========================================================

  const searchData =
    props?.searchData;


  console.log(
    "FULL PROPS FROM HYPERDART:",
    props
  );


  console.log(
    "SEARCH DATA:",
    searchData
  );


  // ==========================================================
  // DETECT COUNTRY ENTITY
  // ==========================================================

  const detectedEntity =
    searchData?.entities?.find(
      (item) =>
        item?.entityType ===
          "COUNTRY" ||
        item?.entityInfo
          ?.countryCode ||
        item?.entityInfo
          ?.countryName
    );


  // ==========================================================
  // DETECT QUERY
  // ==========================================================

  const detectedQuery =
    searchData?.query ||
    props?.query ||
    props?.searchQuery ||
    "";


  // ==========================================================
  // EXTRACT COUNTRY FROM ENTITY
  // ==========================================================

  const entityCountryCode =
    detectedEntity
      ?.entityInfo
      ?.countryCode ||
    null;


  const entityCountryName =
    detectedEntity
      ?.entityInfo
      ?.countryName ||
    detectedEntity
      ?.primaryText ||
    detectedEntity
      ?.sourceValue ||
    "";


  // ==========================================================
  // RESOLVE COUNTRY
  //
  // Priority:
  //
  // 1. entityInfo.countryCode
  // 2. entityInfo.countryName
  // 3. sourceValue
  // 4. complete search query
  // 5. US fallback
  // ==========================================================

  const detectedCountry =
    resolveCountryCode(
      entityCountryCode
    ) ||
    resolveCountryCode(
      entityCountryName
    ) ||
    resolveCountryCode(
      detectedQuery
    ) ||
    "US";


  // ==========================================================
  // DETECT YEAR
  // ==========================================================

  const detectedYearMatch =
    String(
      detectedQuery || ""
    ).match(
      /\b(20\d{2})\b/
    );


  const detectedYear =
    detectedYearMatch
      ? Number(
          detectedYearMatch[1]
        )
      : CURRENT_YEAR;


  // ==========================================================
  // STATE
  // ==========================================================

  const [
    country,
    setCountry,
  ] =
    useState(
      String(
        detectedCountry
      ).toUpperCase()
    );


  const [
    year,
    setYear,
  ] =
    useState(
      YEARS.includes(
        detectedYear
      )
        ? detectedYear
        : CURRENT_YEAR
    );


  const [
    holidays,
    setHolidays,
  ] =
    useState([]);


  const [
    loading,
    setLoading,
  ] =
    useState(true);


  const [
    error,
    setError,
  ] =
    useState("");


  const [
    search,
    setSearch,
  ] =
    useState("");


  const [
    hoveredIndex,
    setHoveredIndex,
  ] =
    useState(null);


  const [
    imageErrors,
    setImageErrors,
  ] =
    useState({});


  // ==========================================================
  // KEEP COUNTRY IN SYNC WITH MAIN SEARCH
  //
  // This is the important part.
  //
  // If main search changes:
  //
  // United States -> US
  // Canada -> CA
  // Argentina -> AR
  // India -> IN
  // Japan -> JP
  // etc.
  //
  // The component automatically changes.
  // ==========================================================

  useEffect(() => {

    const resolved =
      resolveCountryCode(
        entityCountryCode
      ) ||
      resolveCountryCode(
        entityCountryName
      ) ||
      resolveCountryCode(
        detectedQuery
      );


    if (
      resolved &&
      resolved !== country
    ) {

      console.log(
        "[Holiday Calendar] Main search detected country:",
        resolved
      );

      setCountry(
        resolved
      );
    }


    const yearMatch =
      String(
        detectedQuery || ""
      ).match(
        /\b(20\d{2})\b/
      );


    if (yearMatch) {

      const newYear =
        Number(
          yearMatch[1]
        );


      if (
        YEARS.includes(
          newYear
        ) &&
        newYear !== year
      ) {

        setYear(
          newYear
        );
      }
    }

  }, [
    entityCountryCode,
    entityCountryName,
    detectedQuery,
  ]);


  // ==========================================================
  // SELECTED COUNTRY
  // ==========================================================

  const selectedCountry =
    COUNTRIES.find(
      (item) =>
        item.code ===
        country
    );


  const countryName =
    selectedCountry?.name ||
    country;


  // ==========================================================
  // LOAD HOLIDAYS
  // ==========================================================

  const loadHolidays =
    async (
      selectedCountry,
      selectedYear
    ) => {

      if (
        !selectedCountry ||
        !selectedYear
      ) {
        return;
      }


      setLoading(
        true
      );

      setError("");


      try {

        console.log(
          "[Holiday Calendar] Country:",
          selectedCountry
        );


        console.log(
          "[Holiday Calendar] Year:",
          selectedYear
        );


        const url =
          `/api/holidays?country=${encodeURIComponent(
            selectedCountry
          )}&year=${encodeURIComponent(
            selectedYear
          )}`;


        console.log(
          "[Holiday Calendar] Request:",
          url
        );


        const response =
          await fetch(
            url
          );


        console.log(
          "[Holiday Calendar] Status:",
          response.status
        );


        const text =
          await response.text();


        console.log(
          "[Holiday Calendar] Response:",
          text.slice(
            0,
            500
          )
        );


        let data =
          [];


        if (
          text.trim()
        ) {

          try {

            data =
              JSON.parse(
                text
              );

          } catch (
            jsonError
          ) {

            console.error(
              "[Holiday Calendar] JSON error:",
              jsonError
            );

            throw new Error(
              "The holiday service returned invalid JSON."
            );
          }
        }


        if (
          !response.ok
        ) {

          throw new Error(
            data?.error ||
              `Holiday service returned ${response.status}.`
          );
        }


        if (
          !Array.isArray(
            data
          )
        ) {

          console.warn(
            "[Holiday Calendar] Unexpected response:",
            data
          );

          data = [];
        }


        setHolidays(
          data
        );

      } catch (
        err
      ) {

        console.error(
          "[Holiday Calendar] API error:",
          err
        );


        setError(
          err?.message ||
            "Unable to load holiday information."
        );


        setHolidays(
          []
        );

      } finally {

        setLoading(
          false
        );
      }
    };


  // ==========================================================
  // FETCH WHEN COUNTRY OR YEAR CHANGES
  // ==========================================================

  useEffect(() => {

    loadHolidays(
      country,
      year
    );

  }, [
    country,
    year,
  ]);


  // ==========================================================
  // COMPONENT LOADED
  // ==========================================================

  useEffect(() => {

    try {

      props
        ?.messageHandlers
        ?.componentLoaded();

    } catch (
      error
    ) {

      console.warn(
        "[Holiday Calendar] componentLoaded handler unavailable:",
        error
      );
    }

  }, []);


  // ==========================================================
  // FILTER HOLIDAYS
  // ==========================================================

  const filteredHolidays =
    useMemo(() => {

      if (
        !search.trim()
      ) {
        return holidays;
      }


      const query =
        search
          .trim()
          .toLowerCase();


      return holidays.filter(
        (
          holiday
        ) => {

          const name =
            holiday?.name ||
            "";


          const localName =
            holiday?.localName ||
            "";


          const types =
            Array.isArray(
              holiday
                ?.holidayTypes
            )
              ? holiday.holidayTypes.join(
                  " "
                )
              : "";


          return (
            name
              .toLowerCase()
              .includes(
                query
              ) ||
            localName
              .toLowerCase()
              .includes(
                query
              ) ||
            types
              .toLowerCase()
              .includes(
                query
              )
          );
        }
      );

    }, [
      holidays,
      search,
    ]);


  // ==========================================================
  // SORT HOLIDAYS
  // ==========================================================

  const sortedHolidays =
    useMemo(() => {

      return [
        ...filteredHolidays,
      ].sort(
        (
          a,
          b
        ) => {

          const first =
            parseDateSafely(
              a?.date
            );


          const second =
            parseDateSafely(
              b?.date
            );


          if (
            !first ||
            !second
          ) {
            return 0;
          }


          return (
            first.getTime() -
            second.getTime()
          );
        }
      );

    }, [
      filteredHolidays,
    ]);


  // ==========================================================
  // STATISTICS
  // ==========================================================

  const totalHolidays =
    holidays.length;


  const publicHolidays =
    holidays.filter(
      (
        holiday
      ) =>
        Array.isArray(
          holiday
            ?.holidayTypes
        ) &&
        holiday.holidayTypes.includes(
          "Public"
        )
    ).length;


  const nationalHolidays =
    holidays.filter(
      (
        holiday
      ) =>
        holiday
          ?.nationalHoliday ===
        true
    ).length;


  // ==========================================================
  // IMAGE ERROR
  // ==========================================================

  const handleImageError =
    (index) => {

      setImageErrors(
        (
          previous
        ) => ({
          ...previous,
          [index]: true,
        })
      );
    };


  // ==========================================================
  // CHIP STYLE
  // ==========================================================

  const getChipStyle =
    (type) => {

      const normalized =
        String(
          type || ""
        ).toLowerCase();


      if (
        normalized.includes(
          "national"
        )
      ) {

        return {
          border:
            "1px solid rgba(96,165,250,0.55)",
          color:
            "#93c5fd",
          background:
            "rgba(37,99,235,0.10)",
        };
      }


      if (
        normalized.includes(
          "public"
        )
      ) {

        return {
          border:
            "1px solid rgba(59,130,246,0.45)",
          color:
            "#60a5fa",
          background:
            "rgba(59,130,246,0.08)",
        };
      }


      if (
        normalized.includes(
          "bank"
        )
      ) {

        return {
          border:
            "1px solid rgba(74,222,128,0.42)",
          color:
            "#86efac",
          background:
            "rgba(34,197,94,0.07)",
        };
      }


      if (
        normalized.includes(
          "school"
        )
      ) {

        return {
          border:
            "1px solid rgba(196,181,253,0.40)",
          color:
            "#c4b5fd",
          background:
            "rgba(139,92,246,0.08)",
        };
      }


      return {
        border:
          "1px solid rgba(148,163,184,0.30)",
        color:
          "#cbd5e1",
        background:
          "rgba(148,163,184,0.06)",
      };
    };


  // ==========================================================
  // HOLIDAY CARD
  // ==========================================================

  const HolidayCard =
    ({
      holiday,
      index,
    }) => {

      const image =
        imageErrors[index]
          ? FALLBACK_IMAGE
          : getHolidayImage(
              holiday
            );


      const isHovered =
        hoveredIndex ===
        index;


      const types =
        Array.isArray(
          holiday
            ?.holidayTypes
        )
          ? holiday.holidayTypes
          : [];


      return (

        <Card

          onMouseEnter={() =>
            setHoveredIndex(
              index
            )
          }

          onMouseLeave={() =>
            setHoveredIndex(
              null
            )
          }

          sx={{

            position:
              "relative",

            overflow:
              "hidden",

            borderRadius:
              "24px",

            background:
              "linear-gradient(145deg, rgba(8,17,32,0.94), rgba(3,9,20,0.97))",

            border:
              isHovered
                ? "1px solid rgba(96,165,250,0.72)"
                : "1px solid rgba(96,165,250,0.16)",

            boxShadow:
              isHovered
                ? `
                  0 22px 50px rgba(0,0,0,0.55),
                  0 0 35px rgba(96,165,250,0.20),
                  inset 0 0 30px rgba(96,165,250,0.035)
                `
                : "0 8px 25px rgba(0,0,0,0.34)",

            transform:
              isHovered
                ? "translateY(-7px) scale(1.018)"
                : "translateY(0) scale(1)",

            transition:
              "all 280ms cubic-bezier(0.22,1,0.36,1)",

            cursor:
              "default",

            "&::before":
              {

                content:
                  '""',

                position:
                  "absolute",

                top: 0,

                bottom: 0,

                width:
                  "45%",

                left:
                  isHovered
                    ? "120%"
                    : "-60%",

                background:
                  "linear-gradient(110deg, transparent, rgba(147,197,253,0.10), transparent)",

                transform:
                  "skewX(-18deg)",

                transition:
                  "left 650ms cubic-bezier(0.22,1,0.36,1)",

                pointerEvents:
                  "none",

                zIndex:
                  3,
              },

          }}
        >

          <CardContent
            sx={{
              p: {
                xs: 1.5,
                sm: 2,
              },

              "&:last-child":
                {
                  pb: {
                    xs: 1.5,
                    sm: 2,
                  },
                },
            }}
          >

            <Box
              sx={{
                display:
                  "flex",

                alignItems:
                  "center",

                gap: {
                  xs: 1.2,
                  sm: 1.8,
                },

                minWidth:
                  0,
              }}
            >

              {/* DATE */}

              <Box
                className="holiday-date-box"
                sx={{

                  flexShrink:
                    0,

                  width: {
                    xs: 64,
                    sm: 82,
                  },

                  height: {
                    xs: 84,
                    sm: 104,
                  },

                  borderRadius:
                    "20px",

                  border:
                    isHovered
                      ? "1px solid rgba(96,165,250,0.85)"
                      : "1px solid rgba(96,165,250,0.22)",

                  background:
                    isHovered
                      ? "linear-gradient(145deg, rgba(37,99,235,0.25), rgba(8,20,40,0.96))"
                      : "rgba(7,16,31,0.82)",

                  display:
                    "flex",

                  flexDirection:
                    "column",

                  alignItems:
                    "center",

                  justifyContent:
                    "center",

                  boxShadow:
                    isHovered
                      ? `
                        0 0 22px rgba(96,165,250,0.42),
                        inset 0 0 18px rgba(96,165,250,0.08)
                      `
                      : "none",

                  transform:
                    isHovered
                      ? "translateY(-3px) scale(1.08)"
                      : "translateY(0) scale(1)",

                  transition:
                    "all 280ms cubic-bezier(0.22,1,0.36,1)",
                }}
              >

                <Typography
                  sx={{
                    fontSize: {
                      xs: 9,
                      sm: 11,
                    },

                    fontWeight:
                      800,

                    letterSpacing:
                      "1.8px",

                    color:
                      "#60a5fa",
                  }}
                >
                  {getMonth(
                    holiday?.date
                  )}
                </Typography>


                <Typography
                  sx={{
                    fontSize: {
                      xs: 25,
                      sm: 32,
                    },

                    fontWeight:
                      900,

                    lineHeight:
                      1.1,

                    color:
                      "#f8fafc",

                    letterSpacing:
                      "-1px",
                  }}
                >
                  {getDay(
                    holiday?.date
                  )}
                </Typography>


                <Typography
                  sx={{
                    mt: 0.5,

                    fontSize: {
                      xs: 8,
                      sm: 10,
                    },

                    fontWeight:
                      700,

                    letterSpacing:
                      "1.2px",

                    color:
                      "#7dd3fc",
                  }}
                >
                  {getWeekday(
                    holiday?.date
                  )}
                </Typography>

              </Box>


              {/* IMAGE */}

              <Box
                sx={{
                  flexShrink:
                    0,

                  width: {
                    xs: 86,
                    sm: 116,
                  },

                  height: {
                    xs: 86,
                    sm: 116,
                  },

                  overflow:
                    "hidden",

                  borderRadius:
                    "20px",

                  border:
                    isHovered
                      ? "1px solid rgba(96,165,250,0.60)"
                      : "1px solid rgba(96,165,250,0.16)",

                  boxShadow:
                    isHovered
                      ? "0 12px 28px rgba(0,0,0,0.45)"
                      : "0 6px 18px rgba(0,0,0,0.28)",

                  transition:
                    "all 300ms ease",
                }}
              >

                <Box
                  component="img"

                  src={image}

                  alt={
                    holiday?.name ||
                    "Holiday"
                  }

                  onError={() =>
                    handleImageError(
                      index
                    )
                  }

                  sx={{
                    width:
                      "100%",

                    height:
                      "100%",

                    objectFit:
                      "cover",

                    display:
                      "block",

                    transform:
                      isHovered
                        ? "scale(1.10)"
                        : "scale(1)",

                    filter:
                      isHovered
                        ? "brightness(1.10) saturate(1.12)"
                        : "brightness(0.82) saturate(0.90)",

                    transition:
                      "all 500ms cubic-bezier(0.22,1,0.36,1)",
                  }}
                />

              </Box>


              {/* INFORMATION */}

              <Box
                sx={{
                  flex: 1,

                  minWidth: 0,

                  overflow:
                    "hidden",
                }}
              >

                <Typography
                  sx={{
                    fontSize: {
                      xs: 14,
                      sm: 17,
                    },

                    fontWeight:
                      800,

                    color:
                      isHovered
                        ? "#ffffff"
                        : "#eaf2ff",

                    lineHeight:
                      1.25,

                    overflow:
                      "hidden",

                    textOverflow:
                      "ellipsis",

                    display:
                      "-webkit-box",

                    WebkitLineClamp:
                      2,

                    WebkitBoxOrient:
                      "vertical",

                    transform:
                      isHovered
                        ? "translateX(3px)"
                        : "translateX(0)",

                    transition:
                      "all 260ms ease",
                  }}
                >
                  {holiday?.name ||
                    "Unnamed Holiday"}
                </Typography>


                <Typography
                  sx={{
                    mt: 0.8,

                    fontSize: {
                      xs: 10,
                      sm: 12,
                    },

                    color:
                      "#93c5fd",

                    fontWeight:
                      500,
                  }}
                >
                  {formatDate(
                    holiday?.date
                  )}
                </Typography>


                <Box
                  sx={{
                    display:
                      "flex",

                    flexWrap:
                      "wrap",

                    gap:
                      0.55,

                    mt: 1.1,
                  }}
                >

                  {holiday?.nationalHoliday &&
                    !types.includes(
                      "National"
                    ) && (

                      <Chip
                        label="National"
                        size="small"
                        sx={{
                          height:
                            23,

                          fontSize:
                            10,

                          fontWeight:
                            700,

                          border:
                            "1px solid rgba(96,165,250,0.55)",

                          color:
                            "#93c5fd",

                          background:
                            "rgba(37,99,235,0.10)",
                        }}
                      />

                    )}


                  {types
                    .slice(
                      0,
                      4
                    )
                    .map(
                      (
                        type
                      ) => {

                        const style =
                          getChipStyle(
                            type
                          );


                        return (

                          <Chip
                            key={
                              type
                            }

                            label={
                              type
                            }

                            size="small"

                            sx={{
                              height:
                                23,

                              fontSize:
                                10,

                              fontWeight:
                                700,

                              border:
                                style.border,

                              color:
                                style.color,

                              background:
                                style.background,

                              transition:
                                "all 200ms ease",

                              "&:hover":
                                {
                                  transform:
                                    "translateY(-2px)",
                                },
                            }}
                          />

                        );
                      }
                    )}

                </Box>

              </Box>

            </Box>

          </CardContent>

        </Card>
      );
    };


  // ==========================================================
  // STYLES
  // ==========================================================

  const styles = {

    root: {

      position:
        "relative",

      width:
        "100%",

      minHeight:
        "100%",

      overflow:
        "hidden",

      color:
        "#f8fafc",

      backgroundImage:
        `
        linear-gradient(
          180deg,
          rgba(2,6,15,0.46) 0%,
          rgba(2,8,20,0.62) 38%,
          rgba(3,9,22,0.78) 70%,
          rgba(2,6,15,0.94) 100%
        ),
        url("/holiday-bg.png")
        `,

      backgroundSize:
        "cover",

      backgroundPosition:
        "center",

      backgroundRepeat:
        "no-repeat",

      backgroundAttachment:
        "scroll",

      borderRadius:
        "28px",

      "&::before":
        {
          content:
            '""',

          position:
            "absolute",

          inset:
            0,

          background:
            `
            radial-gradient(
              circle at 50% 5%,
              rgba(59,130,246,0.16),
              transparent 40%
            ),
            linear-gradient(
              90deg,
              rgba(2,6,15,0.25),
              transparent 35%,
              transparent 65%,
              rgba(2,6,15,0.25)
            )
            `,

          pointerEvents:
            "none",

          zIndex:
            0,
        },
    },
  };


  // ==========================================================
  // RENDER
  // ==========================================================

  return (

    <Box
      sx={
        styles.root
      }
    >

      {/* ======================================================
          MAIN PANEL
          ====================================================== */}

      <Box
        sx={{
          position:
            "relative",

          zIndex:
            1,

          width:
            "100%",

          maxWidth:
            760,

          margin:
            "0 auto",

          padding: {
            xs: 1.5,
            sm: 2.5,
          },
        }}
      >

        {/* ====================================================
            HEADER
            ==================================================== */}

        <Box
          sx={{
            borderRadius:
              "28px",

            padding: {
              xs: 2,
              sm: 3,
            },

            background:
              "linear-gradient(145deg, rgba(5,15,30,0.92), rgba(2,8,20,0.94))",

            border:
              "1px solid rgba(96,165,250,0.24)",

            boxShadow:
              `
              0 20px 60px rgba(0,0,0,0.40),
              inset 0 0 40px rgba(96,165,250,0.025)
              `,

            backdropFilter:
              "blur(18px)",
          }}
        >

          <Typography
            sx={{
              fontSize: {
                xs: 9,
                sm: 11,
              },

              fontWeight:
                800,

              letterSpacing:
                "3px",

              color:
                "#60a5fa",

              mb: 0.8,
            }}
          >
            HOLIDAY INTELLIGENCE
          </Typography>


          <Typography
            sx={{
              fontSize: {
                xs: 28,
                sm: 38,
              },

              fontWeight:
                900,

              letterSpacing:
                "-1.5px",

              lineHeight:
                1.05,

              color:
                "#f8fafc",
            }}
          >
            Holiday Calendar
          </Typography>


          <Typography
            sx={{
              mt: 1,

              fontSize: {
                xs: 12,
                sm: 14,
              },

              color:
                "#93c5fd",

              lineHeight:
                1.5,
            }}
          >
            Public holidays for{" "}

            <Box
              component="span"
              sx={{
                color:
                  "#60a5fa",

                fontWeight:
                  700,
              }}
            >
              {countryName}
            </Box>

            {" · "}

            <Box
              component="span"
              sx={{
                color:
                  "#7dd3fc",

                fontWeight:
                  700,
              }}
            >
              {year}
            </Box>
          </Typography>


          <Divider
            sx={{
              my: 2.2,

              borderColor:
                "rgba(96,165,250,0.15)",
            }}
          />


          {/* ==================================================
              CONTROLS
              ================================================== */}

          <Box
            sx={{
              display:
                "grid",

              gridTemplateColumns:
                {
                  xs: "1fr",
                  sm: "1.5fr 0.8fr",
                },

              gap:
                1.2,
            }}
          >

            {/* COUNTRY */}

            <FormControl
              fullWidth
              size="small"
              sx={{

                "& .MuiInputLabel-root":
                  {
                    color:
                      "#93a9c4",
                  },

                "& .MuiInputLabel-root.Mui-focused":
                  {
                    color:
                      "#60a5fa",
                  },

                "& .MuiOutlinedInput-root":
                  {
                    color:
                      "#f8fafc",

                    borderRadius:
                      "18px",

                    background:
                      "rgba(5,15,30,0.65)",

                    "& fieldset":
                      {
                        borderColor:
                          "rgba(96,165,250,0.24)",
                      },

                    "&:hover fieldset":
                      {
                        borderColor:
                          "rgba(96,165,250,0.48)",
                      },

                    "&.Mui-focused fieldset":
                      {
                        borderColor:
                          "#3b82f6",
                      },
                  },

                "& .MuiSvgIcon-root":
                  {
                    color:
                      "#60a5fa",
                  },
              }}
            >

              <InputLabel>
                Country
              </InputLabel>


              <Select
                value={
                  COUNTRIES.some(
                    (item) =>
                      item.code ===
                      country
                  )
                    ? country
                    : "US"
                }

                label="Country"

                onChange={(
                  event
                ) =>
                  setCountry(
                    event.target.value
                  )
                }
              >

                {COUNTRIES.map(
                  (
                    item
                  ) => (

                    <MenuItem
                      key={
                        item.code
                      }

                      value={
                        item.code
                      }
                    >

                      <Box
                        sx={{
                          width:
                            "100%",

                          display:
                            "flex",

                          alignItems:
                            "center",

                          justifyContent:
                            "space-between",
                        }}
                      >

                        <Typography>
                          {
                            item.name
                          }
                        </Typography>


                        <Typography
                          sx={{
                            ml: 2,

                            fontSize:
                              11,

                            color:
                              "#60a5fa",

                            fontWeight:
                              800,
                          }}
                        >
                          {
                            item.code
                          }
                        </Typography>

                      </Box>

                    </MenuItem>

                  )
                )}

              </Select>

            </FormControl>


            {/* YEAR */}

            <FormControl
              fullWidth
              size="small"
              sx={{

                "& .MuiInputLabel-root":
                  {
                    color:
                      "#93a9c4",
                  },

                "& .MuiInputLabel-root.Mui-focused":
                  {
                    color:
                      "#60a5fa",
                  },

                "& .MuiOutlinedInput-root":
                  {
                    color:
                      "#f8fafc",

                    borderRadius:
                      "18px",

                    background:
                      "rgba(5,15,30,0.65)",

                    "& fieldset":
                      {
                        borderColor:
                          "rgba(96,165,250,0.24)",
                      },

                    "&:hover fieldset":
                      {
                        borderColor:
                          "rgba(96,165,250,0.48)",
                      },

                    "&.Mui-focused fieldset":
                      {
                        borderColor:
                          "#3b82f6",
                      },
                  },

                "& .MuiSvgIcon-root":
                  {
                    color:
                      "#60a5fa",
                  },
              }}
            >

              <InputLabel>
                Year
              </InputLabel>


              <Select
                value={
                  year
                }

                label="Year"

                onChange={(
                  event
                ) =>
                  setYear(
                    Number(
                      event.target.value
                    )
                  )
                }
              >

                {YEARS.map(
                  (
                    item
                  ) => (

                    <MenuItem
                      key={
                        item
                      }

                      value={
                        item
                      }
                    >
                      {item}
                    </MenuItem>

                  )
                )}

              </Select>

            </FormControl>

          </Box>


          {/* ==================================================
              STATS
              ================================================== */}

          {!loading &&
            !error && (

              <Box
                sx={{
                  display:
                    "grid",

                  gridTemplateColumns:
                    "repeat(3, 1fr)",

                  gap:
                    {
                      xs: 0.7,
                      sm: 1,
                    },

                  mt: 2,
                }}
              >

                {/* TOTAL */}

                <Box
                  sx={{
                    borderRadius:
                      "18px",

                    border:
                      "1px solid rgba(96,165,250,0.18)",

                    background:
                      "rgba(8,20,38,0.58)",

                    padding:
                      {
                        xs: 1.2,
                        sm: 1.5,
                      },

                    transition:
                      "all 220ms ease",

                    "&:hover":
                      {
                        transform:
                          "translateY(-3px)",

                        borderColor:
                          "rgba(96,165,250,0.45)",

                        background:
                          "rgba(14,31,55,0.72)",
                      },
                  }}
                >

                  <Typography
                    sx={{
                      fontSize:
                        10,

                      fontWeight:
                        800,

                      letterSpacing:
                        "1.4px",

                      color:
                        "#7f9abb",
                    }}
                  >
                    TOTAL
                  </Typography>


                  <Typography
                    sx={{
                      mt: 0.4,

                      fontSize:
                        {
                          xs: 20,
                          sm: 25,
                        },

                      fontWeight:
                        900,

                      color:
                        "#f8fafc",
                    }}
                  >
                    {
                      totalHolidays
                    }
                  </Typography>

                </Box>


                {/* PUBLIC */}

                <Box
                  sx={{
                    borderRadius:
                      "18px",

                    border:
                      "1px solid rgba(96,165,250,0.18)",

                    background:
                      "rgba(8,20,38,0.58)",

                    padding:
                      {
                        xs: 1.2,
                        sm: 1.5,
                      },

                    transition:
                      "all 220ms ease",

                    "&:hover":
                      {
                        transform:
                          "translateY(-3px)",

                        borderColor:
                          "rgba(96,165,250,0.45)",

                        background:
                          "rgba(14,31,55,0.72)",
                      },
                  }}
                >

                  <Typography
                    sx={{
                      fontSize:
                        10,

                      fontWeight:
                        800,

                      letterSpacing:
                        "1.4px",

                      color:
                        "#7f9abb",
                    }}
                  >
                    PUBLIC
                  </Typography>


                  <Typography
                    sx={{
                      mt: 0.4,

                      fontSize:
                        {
                          xs: 20,
                          sm: 25,
                        },

                      fontWeight:
                        900,

                      color:
                        "#60a5fa",
                    }}
                  >
                    {
                      publicHolidays
                    }
                  </Typography>

                </Box>


                {/* NATIONAL */}

                <Box
                  sx={{
                    borderRadius:
                      "18px",

                    border:
                      "1px solid rgba(96,165,250,0.18)",

                    background:
                      "rgba(8,20,38,0.58)",

                    padding:
                      {
                        xs: 1.2,
                        sm: 1.5,
                      },

                    transition:
                      "all 220ms ease",

                    "&:hover":
                      {
                        transform:
                          "translateY(-3px)",

                        borderColor:
                          "rgba(96,165,250,0.45)",

                        background:
                          "rgba(14,31,55,0.72)",
                      },
                  }}
                >

                  <Typography
                    sx={{
                      fontSize:
                        10,

                      fontWeight:
                        800,

                      letterSpacing:
                        "1.4px",

                      color:
                        "#7f9abb",
                    }}
                  >
                    NATIONAL
                  </Typography>


                  <Typography
                    sx={{
                      mt: 0.4,

                      fontSize:
                        {
                          xs: 20,
                          sm: 25,
                        },

                      fontWeight:
                        900,

                      color:
                        "#f8fafc",
                    }}
                  >
                    {
                      nationalHolidays
                    }
                  </Typography>

                </Box>

              </Box>

            )}


          {/* ==================================================
              HOLIDAY FILTER
              ================================================== */}

          {!loading &&
            !error &&
            holidays.length >
              0 && (

              <TextField
                fullWidth

                size="small"

                value={
                  search
                }

                onChange={(
                  event
                ) =>
                  setSearch(
                    event.target.value
                  )
                }

                placeholder="Filter holidays..."

                sx={{
                  mt: 2,

                  "& .MuiOutlinedInput-root":
                    {
                      borderRadius:
                        "16px",

                      color:
                        "#f8fafc",

                      background:
                        "rgba(5,15,30,0.58)",

                      "& fieldset":
                        {
                          borderColor:
                            "rgba(96,165,250,0.18)",
                        },

                      "&:hover fieldset":
                        {
                          borderColor:
                            "rgba(96,165,250,0.40)",
                        },

                      "&.Mui-focused fieldset":
                        {
                          borderColor:
                            "#3b82f6",
                        },
                    },

                  "& input::placeholder":
                    {
                      color:
                        "#7187a3",

                      opacity:
                        1,
                    },
                }}
              />

            )}

        </Box>


        {/* ======================================================
            HOLIDAY LIST
            ====================================================== */}

        <Box
          sx={{
            mt: 2,

            borderRadius:
              "28px",

            padding:
              {
                xs: 1.5,
                sm: 2.5,
              },

            background:
              "rgba(2,9,20,0.76)",

            border:
              "1px solid rgba(96,165,250,0.16)",

            boxShadow:
              "0 20px 60px rgba(0,0,0,0.35)",

            backdropFilter:
              "blur(16px)",
          }}
        >

          <Box
            sx={{
              display:
                "flex",

              alignItems:
                "center",

              justifyContent:
                "space-between",

              gap:
                1,

              mb: 1.5,
            }}
          >

            <Box>

              <Typography
                sx={{
                  fontSize:
                    11,

                  fontWeight:
                    800,

                  letterSpacing:
                    "2px",

                  color:
                    "#7f9abb",
                }}
              >
                HOLIDAY SCHEDULE
              </Typography>


              <Typography
                sx={{
                  mt: 0.35,

                  fontSize:
                    13,

                  color:
                    "#93c5fd",
                }}
              >
                {search
                  ? `${sortedHolidays.length} matching holidays`
                  : `${holidays.length} holidays`}
              </Typography>

            </Box>


            {!loading &&
              !error &&
              holidays.length >
                0 && (

                <Chip
                  label={
                    `${sortedHolidays.length}`
                  }

                  size="small"

                  sx={{
                    height:
                      28,

                    minWidth:
                      48,

                    borderRadius:
                      "14px",

                    border:
                      "1px solid rgba(96,165,250,0.35)",

                    color:
                      "#60a5fa",

                    background:
                      "rgba(37,99,235,0.08)",

                    fontWeight:
                      800,
                  }}
                />

              )}

          </Box>


          <Divider
            sx={{
              mb: 1.8,

              borderColor:
                "rgba(96,165,250,0.12)",
            }}
          />


          {/* LOADING */}

          {loading && (

            <Box
              sx={{
                minHeight:
                  250,

                display:
                  "flex",

                flexDirection:
                  "column",

                alignItems:
                  "center",

                justifyContent:
                  "center",

                gap:
                  1.5,
              }}
            >

              <CircularProgress
                size={38}
                thickness={3}
                sx={{
                  color:
                    "#60a5fa",
                }}
              />


              <Typography
                sx={{
                  fontSize:
                    12,

                  color:
                    "#7f9abb",
                }}
              >
                Loading holiday intelligence...
              </Typography>

            </Box>

          )}


          {/* ERROR */}

          {!loading &&
            error && (

              <Alert
                severity="error"
                sx={{
                  borderRadius:
                    "18px",

                  background:
                    "rgba(127,29,29,0.20)",

                  color:
                    "#fecaca",

                  border:
                    "1px solid rgba(248,113,113,0.25)",

                  "& .MuiAlert-icon":
                    {
                      color:
                        "#f87171",
                    },
                }}
              >
                {error}
              </Alert>

            )}


          {/* EMPTY */}

          {!loading &&
            !error &&
            holidays.length ===
              0 && (

              <Alert
                severity="info"
                sx={{
                  borderRadius:
                    "18px",

                  background:
                    "rgba(30,64,175,0.12)",

                  color:
                    "#bfdbfe",

                  border:
                    "1px solid rgba(96,165,250,0.22)",

                  "& .MuiAlert-icon":
                    {
                      color:
                        "#60a5fa",
                    },
                }}
              >
                No holiday data was returned for{" "}
                {countryName} in{" "}
                {year}.
              </Alert>

            )}


          {/* NO SEARCH RESULTS */}

          {!loading &&
            !error &&
            holidays.length >
              0 &&
            sortedHolidays.length ===
              0 && (

              <Box
                sx={{
                  minHeight:
                    180,

                  display:
                    "flex",

                  flexDirection:
                    "column",

                  alignItems:
                    "center",

                  justifyContent:
                    "center",

                  textAlign:
                    "center",

                  px:
                    2,
                }}
              >

                <Typography
                  sx={{
                    fontSize:
                      18,

                    fontWeight:
                      800,

                    color:
                      "#eaf2ff",
                  }}
                >
                  No matching holidays
                </Typography>


                <Typography
                  sx={{
                    mt: 0.7,

                    fontSize:
                      12,

                    color:
                      "#7187a3",
                  }}
                >
                  Try another search term.
                </Typography>

              </Box>

            )}


          {/* HOLIDAY CARDS */}

          {!loading &&
            !error &&
            sortedHolidays.length >
              0 && (

              <Box
                sx={{
                  display:
                    "flex",

                  flexDirection:
                    "column",

                  gap:
                    1.2,
                }}
              >

                {sortedHolidays.map(
                  (
                    holiday,
                    index
                  ) => (

                    <HolidayCard
                      key={
                        `${holiday?.date}-${holiday?.name}-${index}`
                      }

                      holiday={
                        holiday
                      }

                      index={
                        index
                      }
                    />

                  )
                )}

              </Box>

            )}

        </Box>


        {/* ======================================================
            FOOTER
            ====================================================== */}

        <Box
          sx={{
            mt: 1.5,

            px: 1,

            display:
              "flex",

            alignItems:
              "center",

            justifyContent:
              "space-between",

            flexWrap:
              "wrap",

            gap:
              1,
          }}
        >

          <Typography
            sx={{
              fontSize:
                9,

              letterSpacing:
                "1px",

              color:
                "rgba(148,163,184,0.72)",
            }}
          >
            POWERED BY NAGER.DATE
          </Typography>


          <Typography
            sx={{
              fontSize:
                9,

              letterSpacing:
                "1px",

              color:
                "rgba(96,165,250,0.70)",
            }}
          >
            HYPERDART · LOCAL DEVELOPMENT
          </Typography>

        </Box>

      </Box>


      {/* ======================================================
          DECORATIVE BLUE GLOW
          ====================================================== */}

      <Box
        sx={{
          position:
            "absolute",

          top:
            "8%",

          right:
            "-120px",

          width:
            300,

          height:
            300,

          borderRadius:
            "50%",

          background:
            "radial-gradient(circle, rgba(37,99,235,0.12), transparent 70%)",

          filter:
            "blur(20px)",

          pointerEvents:
            "none",

          zIndex:
            0,
        }}
      />


      <Box
        sx={{
          position:
            "absolute",

          bottom:
            "5%",

          left:
            "-150px",

          width:
            350,

          height:
            350,

          borderRadius:
            "50%",

          background:
            "radial-gradient(circle, rgba(14,165,233,0.10), transparent 70%)",

          filter:
            "blur(25px)",

          pointerEvents:
            "none",

          zIndex:
            0,
        }}
      />

    </Box>
  );
}


// ============================================================
// EXPORT
// ============================================================

export default NewComponent;