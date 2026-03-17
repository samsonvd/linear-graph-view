#!/usr/bin/env node
import { Command } from 'commander';
import { loadCommand as loadShowCommand } from './commands/show.ts'
import { loadCommand as loadGraphCommand } from "./commands/graph.ts";
import {LinearAdapter} from "./utils/linear.ts";


const program = new Command();
program
    .name('linear-graph-view')
    .description('Generate graphs of issues and their relations from Linear')
    .version('0.0.1')
    .option("-J, --json", "JSON output");

const token = process.env.LINEAR_API_TOKEN
if (token === undefined) {
    program.error("LINEAR_API_TOKEN must be set")
}
const linear = new LinearAdapter(token!)

loadShowCommand(program, linear);
loadGraphCommand(program, linear);

await program.parseAsync(process.argv);