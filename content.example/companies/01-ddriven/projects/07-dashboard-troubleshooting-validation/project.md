---
name: Dashboard Troubleshooting & Data Validation
type: Data quality
year: 2025
oneLiner: A step-by-step way of finding why a dashboard number doesn't match: from report filters back through the data layers to the source.
skills: [Data validation, SQL, Excel, Power BI, Medallion layers]
---
## The problem
When a figure on a dashboard doesn't match what the business expects, trust in the whole report drops. The cause can sit anywhere: a filter, missing records, a change in the source system or a step in the data pipeline.

## What I built
A practical validation workflow I use on dashboards:
1. Compare dashboard totals with the source totals
2. Inspect report and dataset filters, and look for missing records
3. Put values in a table visual to review them row by row
4. Check for backend or source-system changes
5. Query the data with SQL when needed, and check samples by hand in Excel
6. Trace the issue back through the Bronze, Silver and Gold data layers
