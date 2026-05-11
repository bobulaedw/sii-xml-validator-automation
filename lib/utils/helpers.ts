import * as fs from "fs";

const filePath = `${__dirname}/../test-data.json`;
export function saveResponse(section: string, data: object) {
  let existing: Record<string, any> = {};
  if (fs.existsSync(filePath)) {
    existing = JSON.parse(fs.readFileSync(filePath, "utf-8"));
  }
  existing[section] = {
    ...data,
    _timestamp: new Date().toISOString(),
  };

  fs.writeFileSync(filePath, JSON.stringify(existing, null, 2));
}
