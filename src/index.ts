#!/usr/bin/env node
import { Command } from 'commander';
import { loadCommand as loadShowCommand } from './commands/show.ts'


const program = new Command();
program
    .name('linear-graph-view')
    .description('Generate graphs of issues and their relations from Linear')
    .version('0.0.1')
    .option("-j, --json", "JSON output");

loadShowCommand(program);

await program.parseAsync(process.argv);