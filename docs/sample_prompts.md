# Sample Prompts

Use these prompts in the Generate with AI tab.

## AI Document Processing Pipeline

```text
Build an Azure document processing pipeline where users upload PDFs, extract fields, store structured results, and view dashboard analytics. The documents may contain PII and the system should be production-ready.
```

```text
Design a pipeline for uploaded invoices. Store the PDF files, trigger processing, extract vendor and amount fields, save results in a database, and expose reporting dashboards.
```

## ETL Data Pipeline

```text
Create a batch ETL pipeline that extracts source data daily, lands raw files, transforms the records, stores curated datasets, and supports analytics reporting.
```

```text
Build an Azure data pipeline for CSV and SQL sources. It should run on a schedule, keep raw data for replay, transform data into a curated layer, and feed BI dashboards.
```

## RAG Pipeline

```text
Design an Azure RAG pipeline that ingests documents, chunks the content, creates embeddings, stores vectors, exposes an API, and supports a chat UI for users.
```

```text
Build a retrieval augmented generation system for internal knowledge documents. It should store documents, index chunks, retrieve relevant passages, and answer questions in a chat interface.
```

## Event-Driven Processing

```text
Create an event-driven Azure architecture where incoming events are queued, processed by workers, persisted to a database, and monitored for failures with retry and dead-letter handling.
```

```text
Build a reliable asynchronous processing workflow. New files or events should trigger processing, use a queue for resilience, and write results to a datastore.
```

## Analytics / Reporting Pipeline

```text
Design an Azure analytics reporting pipeline that collects operational data, stores curated analytics datasets, and provides dashboards for business users.
```

```text
Create a reporting architecture for business KPIs. It should ingest source data, transform it into reporting-ready models, and expose dashboards with access controls.
```

## Vague Prompt for Clarifying Questions

```text
Build a data platform for our team.
```

Expected behavior: the backend should ask clarifying questions instead of generating a weak architecture.

