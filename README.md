# linear-graph-view

_Command line tool to generate dependency graphs from Linear in a variety of formats_

## Usage

```shell
mise run build
./linea-graph-view graph <project-url> -o mermaid --skip-done 
```

## Development

To install dependencies:

```bash
bun install
```

To run:

```bash
bun run src/index.ts
```

This project was created using `bun init` in bun v1.3.10. [Bun](https://bun.com) is a fast all-in-one JavaScript runtime.
