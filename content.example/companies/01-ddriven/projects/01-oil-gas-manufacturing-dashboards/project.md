---
name: Oil & Gas Manufacturing Dashboards
type: Power BI dashboards · Oil & gas
year: 2025
oneLiner: Power BI dashboards for an oil and gas manufacturing client: petroleum distribution performance and product blending composition.
skills: [Power BI, Power Query, DAX, Data modelling, Data validation, Embedded reports]
---
## The problem
An oil and gas manufacturing client needed clear dashboards for two parts of the business:
- A large petrol and diesel distribution network: stations, volumes, profitability, daily and monthly quantities, and possible discrepancies or optimisation
- A finished product blended from about 15–16 components, whose composition was hard to follow from raw numbers

## What I built
Petroleum distribution / performance dashboard: reporting on stations, volumes, profitability and daily and monthly quantities, with views that help spot discrepancies and room for optimisation.

Product blending / composition dashboard: each component's percentage and weight, the total finished product, trends, and density that changes in real time. I helped the client embed the dashboard in Power BI.

Behind both:
- Power Query transformations, appends and merges, table relationships, and fact and dimension tables (star and snowflake schema concepts)
- Conditional DAX so popups and content appear or hide based on the options selected, plus date, percentage and daily-weightage × days-in-month calculations
- Validation: comparing source totals, checking filters and missing records, querying SQL, checking samples in Excel, and tracing issues across the Bronze, Silver and Gold layers

## The result
Client feedback on the blending dashboard was positive: they could understand the product's composition more quickly.
