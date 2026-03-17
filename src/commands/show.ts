import {Command} from "commander";
import {LinearAdapter} from "../utils/linear.ts";
import {getEnrichedIssuesForProjectUrl} from "../utils/issues.ts";

export function loadCommand(prog: Command) {
    prog.command("list")
        .description("Show the relations between issues")
        .argument("project-url", "URL of a linear project")
        .action(async (projectUrl) => {
            const options = prog.opts();
            const token = process.env.LINEAR_API_TOKEN
            if (token === undefined) {
                prog.error("LINEAR_API_TOKEN must be set")
            }
            const client = new LinearAdapter(token)
            const issues = await getEnrichedIssuesForProjectUrl(client, projectUrl)

            issues
                .sort((a, b) => a.id.localeCompare(b.id))
                .forEach(({id, title, milestone, relations}) => {
                if (options.json) {
                    console.log({
                        id,
                        title,
                        milestone: milestone ? {
                            name: milestone?.name,
                            status: milestone?.status,
                            sortOrder: milestone?.sortOrder,
                        } : undefined,
                        relations: relations.map(({id, relationType, title}) => ({
                            id, relationType, title
                        }))
                    })
                } else {
                    if (milestone) {
                        console.log(`${id}: ${title} (${milestone.name} / ${milestone.status})`)
                    } else {
                        console.log(`${id}: ${title}`)
                    }
                    relations.forEach(({id, title, relationType}) => {
                        console.log(`└─ [${relationType}] ${id}: ${title}`)
                    })
                    console.log()
                }
            })
        })
}