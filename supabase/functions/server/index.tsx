import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";

const app = new Hono();

app.use('*', logger(console.log));

app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Helper function to extract JSON from OpenAI response
function extractJSON(content: string): any {
  // Remove markdown code blocks if present
  let cleaned = content.trim();
  
  // Remove ```json and ``` markers
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.slice(7);
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.slice(3);
  }
  
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.slice(0, -3);
  }
  
  cleaned = cleaned.trim();
  
  // Parse the JSON
  return JSON.parse(cleaned);
}

app.get("/make-server-cdccf443/health", (c) => {
  return c.json({ status: "ok" });
});

// Initialize users - create predefined users if they don't exist
app.post("/make-server-cdccf443/init-users", async (c) => {
  try {
    const users = [
      { username: "ben", password: "ben", name: "Ben" },
      { username: "hannah", password: "hannah", name: "Hannah" },
      { username: "reed", password: "reed", name: "Reed" },
      { username: "joe", password: "joe", name: "Joe" },
      { username: "bryn", password: "bryn", name: "Bryn" },
      { username: "brendan", password: "brendan", name: "Brendan" },
    ];

    for (const user of users) {
      const existing = await kv.get(`user:${user.username}`);
      if (!existing) {
        await kv.set(`user:${user.username}`, user);
      }
    }

    return c.json({ success: true, message: "Users initialized" });
  } catch (error) {
    console.log("Error initializing users:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Login endpoint
app.post("/make-server-cdccf443/login", async (c) => {
  try {
    const { username, password } = await c.req.json();

    const user = await kv.get(`user:${username.toLowerCase()}`);

    if (!user || user.password !== password) {
      return c.json({ error: "Invalid username or password" }, 401);
    }

    return c.json({
      success: true,
      user: {
        username: user.username,
        name: user.name
      }
    });
  } catch (error) {
    console.log("Error during login:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Team Goals
app.get("/make-server-cdccf443/team-goals", async (c) => {
  try {
    const goals = await kv.getByPrefix("team-goal:");
    return c.json(goals || []);
  } catch (error) {
    console.log("Error fetching team goals:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.post("/make-server-cdccf443/team-goals", async (c) => {
  try {
    const goal = await c.req.json();
    const id = goal.id || crypto.randomUUID();
    const goalData = { ...goal, id };
    await kv.set(`team-goal:${id}`, goalData);
    return c.json(goalData);
  } catch (error) {
    console.log("Error creating team goal:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.put("/make-server-cdccf443/team-goals/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const updates = await c.req.json();
    const existing = await kv.get(`team-goal:${id}`);
    if (!existing) {
      return c.json({ error: "Team goal not found" }, 404);
    }
    const updated = { ...existing, ...updates, id };
    await kv.set(`team-goal:${id}`, updated);
    return c.json(updated);
  } catch (error) {
    console.log("Error updating team goal:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.delete("/make-server-cdccf443/team-goals/:id", async (c) => {
  try {
    const id = c.req.param("id");
    await kv.del(`team-goal:${id}`);
    return c.json({ success: true });
  } catch (error) {
    console.log("Error deleting team goal:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Employees
app.get("/make-server-cdccf443/employees", async (c) => {
  try {
    const employees = await kv.getByPrefix("employee:");
    return c.json(employees || []);
  } catch (error) {
    console.log("Error fetching employees:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.post("/make-server-cdccf443/employees", async (c) => {
  try {
    const employee = await c.req.json();
    const id = employee.id || crypto.randomUUID();
    const employeeData = { ...employee, id };
    await kv.set(`employee:${id}`, employeeData);
    return c.json(employeeData);
  } catch (error) {
    console.log("Error creating employee:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.put("/make-server-cdccf443/employees/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const updates = await c.req.json();
    const existing = await kv.get(`employee:${id}`);
    if (!existing) {
      return c.json({ error: "Employee not found" }, 404);
    }
    const updated = { ...existing, ...updates, id };
    await kv.set(`employee:${id}`, updated);
    return c.json(updated);
  } catch (error) {
    console.log("Error updating employee:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.delete("/make-server-cdccf443/employees/:id", async (c) => {
  try {
    const id = c.req.param("id");
    await kv.del(`employee:${id}`);
    
    const kpis = await kv.getByPrefix("kpi:");
    const notes = await kv.getByPrefix("note:");
    const goals = await kv.getByPrefix("goal:");
    const work = await kv.getByPrefix("work:");
    
    const kpisToDelete = kpis.filter((k: any) => k.employeeId === id).map((k: any) => `kpi:${k.id}`);
    const notesToDelete = notes.filter((n: any) => n.employeeId === id).map((n: any) => `note:${n.id}`);
    const goalsToDelete = goals.filter((g: any) => g.employeeId === id).map((g: any) => `goal:${g.id}`);
    const workToDelete = work.filter((w: any) => w.employeeId === id).map((w: any) => `work:${w.id}`);
    
    if (kpisToDelete.length > 0 || notesToDelete.length > 0 || goalsToDelete.length > 0 || workToDelete.length > 0) {
      await kv.mdel([...kpisToDelete, ...notesToDelete, ...goalsToDelete, ...workToDelete]);
    }
    
    return c.json({ success: true });
  } catch (error) {
    console.log("Error deleting employee:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// KPIs
app.get("/make-server-cdccf443/kpis", async (c) => {
  try {
    const kpis = await kv.getByPrefix("kpi:");
    return c.json(kpis || []);
  } catch (error) {
    console.log("Error fetching KPIs:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.post("/make-server-cdccf443/kpis", async (c) => {
  try {
    const kpi = await c.req.json();
    const id = kpi.id || crypto.randomUUID();
    const kpiData = { ...kpi, id };
    await kv.set(`kpi:${id}`, kpiData);
    return c.json(kpiData);
  } catch (error) {
    console.log("Error creating KPI:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.put("/make-server-cdccf443/kpis/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const updates = await c.req.json();
    const existing = await kv.get(`kpi:${id}`);
    if (!existing) {
      return c.json({ error: "KPI not found" }, 404);
    }
    const updated = { ...existing, ...updates, id };
    await kv.set(`kpi:${id}`, updated);
    return c.json(updated);
  } catch (error) {
    console.log("Error updating KPI:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Notes
app.get("/make-server-cdccf443/notes", async (c) => {
  try {
    const notes = await kv.getByPrefix("note:");
    return c.json(notes || []);
  } catch (error) {
    console.log("Error fetching notes:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.post("/make-server-cdccf443/notes", async (c) => {
  try {
    const note = await c.req.json();
    const id = note.id || crypto.randomUUID();
    const noteData = { ...note, id };
    await kv.set(`note:${id}`, noteData);
    return c.json(noteData);
  } catch (error) {
    console.log("Error creating note:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.delete("/make-server-cdccf443/notes/:id", async (c) => {
  try {
    const id = c.req.param("id");
    await kv.del(`note:${id}`);
    return c.json({ success: true });
  } catch (error) {
    console.log("Error deleting note:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Employee Goals
app.get("/make-server-cdccf443/employee-goals", async (c) => {
  try {
    const goals = await kv.getByPrefix("goal:");
    return c.json(goals || []);
  } catch (error) {
    console.log("Error fetching employee goals:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.post("/make-server-cdccf443/employee-goals", async (c) => {
  try {
    const goal = await c.req.json();
    const id = goal.id || crypto.randomUUID();
    const goalData = { ...goal, id };
    await kv.set(`goal:${id}`, goalData);
    return c.json(goalData);
  } catch (error) {
    console.log("Error creating employee goal:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.put("/make-server-cdccf443/employee-goals/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const updates = await c.req.json();
    const existing = await kv.get(`goal:${id}`);
    if (!existing) {
      return c.json({ error: "Goal not found" }, 404);
    }
    const updated = { ...existing, ...updates, id };
    await kv.set(`goal:${id}`, updated);
    return c.json(updated);
  } catch (error) {
    console.log("Error updating employee goal:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.delete("/make-server-cdccf443/employee-goals/:id", async (c) => {
  try {
    const id = c.req.param("id");
    await kv.del(`goal:${id}`);
    return c.json({ success: true });
  } catch (error) {
    console.log("Error deleting employee goal:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Work Items
app.get("/make-server-cdccf443/work", async (c) => {
  try {
    const work = await kv.getByPrefix("work:");
    return c.json(work || []);
  } catch (error) {
    console.log("Error fetching work items:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.post("/make-server-cdccf443/work", async (c) => {
  try {
    const workItem = await c.req.json();
    const id = workItem.id || crypto.randomUUID();
    const workData = { ...workItem, id };
    await kv.set(`work:${id}`, workData);
    return c.json(workData);
  } catch (error) {
    console.log("Error creating work item:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.put("/make-server-cdccf443/work/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const updates = await c.req.json();
    const existing = await kv.get(`work:${id}`);
    if (!existing) {
      return c.json({ error: "Work item not found" }, 404);
    }
    const updated = { ...existing, ...updates, id };
    await kv.set(`work:${id}`, updated);
    return c.json(updated);
  } catch (error) {
    console.log("Error updating work item:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.delete("/make-server-cdccf443/work/:id", async (c) => {
  try {
    const id = c.req.param("id");
    await kv.del(`work:${id}`);
    return c.json({ success: true });
  } catch (error) {
    console.log("Error deleting work item:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// 🔥 UNIVERSAL AI-POWERED DATA PARSER - Handles ALL categories intelligently
app.post("/make-server-cdccf443/ai-smart-entry", async (c) => {
  try {
    const { text } = await c.req.json();
    
    console.log("🤖 AI Smart Entry - Analyzing input...");
    console.log("Input text:", text);

    // Get all employees for reference
    const employees = await kv.getByPrefix("employee:");
    const employeeNames = employees.map((e: any) => e.name);
    
    const openaiKey = Deno.env.get("OPENAI_API_KEY");
    if (!openaiKey) {
      return c.json({ error: "OpenAI API key not configured" }, 500);
    }

    // STEP 1: Classify what type of data this is
    console.log("📊 Step 1: Classifying data type...");
    const classifyResponse = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${openaiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are a data classifier for an employee management system. Analyze the input and determine what category it belongs to.

Categories:
1. "kpis" - Weekly performance metrics (calls, meetings, BCs, MOATs, submissions, etc.)
2. "notes" - 1-on-1 meeting notes (wins, issues, coaching, action items)
3. "goals" - Employee goals or objectives
4. "work" - Work items, tasks, or focus areas (with priority/status)
5. "structure" - Daily routine, schedule, or work structure

Return ONLY a JSON object with this structure:
{
  "category": "kpis" | "notes" | "goals" | "work" | "structure",
  "confidence": 0.0 to 1.0,
  "reason": "brief explanation"
}`
          },
          {
            role: "user",
            content: text
          }
        ],
        temperature: 0.1,
      }),
    });

    if (!classifyResponse.ok) {
      const error = await classifyResponse.text();
      console.error("OpenAI classification error:", error);
      return c.json({ error: "Failed to classify data: " + error }, 500);
    }

    const classifyData = await classifyResponse.json();
    const classification = extractJSON(classifyData.choices[0].message.content);
    
    console.log(`✅ Classified as: ${classification.category} (${Math.round(classification.confidence * 100)}% confident)`);
    console.log(`📝 Reason: ${classification.reason}`);

    // STEP 2: Parse based on category
    console.log(`📊 Step 2: Parsing as ${classification.category}...`);
    
    const results: any[] = [];
    
    if (classification.category === "kpis") {
      // Parse KPI data
      const parseResponse = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: `Extract KPI metrics. Known employees: ${employeeNames.join(", ")}

Return JSON array:
[{
  "name": "Employee Name",
  "week": "YYYY-MM-WXX" or null (infer from context if possible),
  "calls": number or null,
  "meetings": number or null,
  "bcs": number or null,
  "moats": number or null,
  "submissions": number or null
}]

Be flexible with formatting and infer the week if context clues exist.`
            },
            { role: "user", content: text }
          ],
          temperature: 0.1,
        }),
      });

      const parseData = await parseResponse.json();
      const parsed = extractJSON(parseData.choices[0].message.content);

      // Generate default week if not provided
      const defaultWeek = (() => {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const weekNum = String(Math.ceil(now.getDate() / 7)).padStart(2, '0');
        return `${year}-${month}-W${weekNum}`;
      })();

      for (const entry of parsed) {
        const employee = employees.find((emp: any) => 
          emp.name.toLowerCase().includes(entry.name.toLowerCase()) ||
          entry.name.toLowerCase().includes(emp.name.toLowerCase())
        );

        if (!employee) continue;

        const week = entry.week || defaultWeek;
        const kpis = await kv.getByPrefix("kpi:");
        let existingKpi = kpis.find((k: any) => k.employeeId === employee.id && k.week === week);

        const kpiData = {
          employeeId: employee.id,
          week,
          calls: entry.calls ?? (existingKpi?.calls || 0),
          meetings: entry.meetings ?? (existingKpi?.meetings || 0),
          bcs: entry.bcs ?? (existingKpi?.bcs || 0),
          moats: entry.moats ?? (existingKpi?.moats || 0),
          submissions: entry.submissions ?? (existingKpi?.submissions || 0),
          targetCalls: existingKpi?.targetCalls || (employee.department === 'Sales / Program Management' ? 500 : 300),
          targetMeetings: existingKpi?.targetMeetings || 10,
          targetBcs: existingKpi?.targetBcs || 25,
          targetMoats: existingKpi?.targetMoats || 25,
          targetSubmissions: existingKpi?.targetSubmissions || 3,
        };

        if (existingKpi) {
          const updated = { ...existingKpi, ...kpiData, id: existingKpi.id };
          await kv.set(`kpi:${existingKpi.id}`, updated);
          results.push({ type: "kpi", employee: employee.name, action: "updated" });
        } else {
          const id = crypto.randomUUID();
          await kv.set(`kpi:${id}`, { ...kpiData, id });
          results.push({ type: "kpi", employee: employee.name, action: "created" });
        }
      }
    }
    
    else if (classification.category === "notes") {
      // Parse 1-on-1 notes
      const parseResponse = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: `Extract 1-on-1 notes. Known employees: ${employeeNames.join(", ")}

Return JSON array:
[{
  "name": "Employee Name",
  "date": "YYYY-MM-DD" or null (use today if not specified),
  "wins": "text" or null,
  "issues": "text" or null,
  "coaching": "text" or null,
  "actionItems": "text" or null
}]`
            },
            { role: "user", content: text }
          ],
          temperature: 0.2,
        }),
      });

      const parseData = await parseResponse.json();
      const parsed = extractJSON(parseData.choices[0].message.content);

      for (const entry of parsed) {
        const employee = employees.find((emp: any) => 
          emp.name.toLowerCase().includes(entry.name.toLowerCase()) ||
          entry.name.toLowerCase().includes(emp.name.toLowerCase())
        );

        if (!employee) continue;

        const noteData = {
          employeeId: employee.id,
          date: entry.date || new Date().toISOString().split('T')[0],
          wins: entry.wins,
          issues: entry.issues,
          coaching: entry.coaching,
          actionItems: entry.actionItems,
        };

        const id = crypto.randomUUID();
        await kv.set(`note:${id}`, { ...noteData, id });
        results.push({ type: "note", employee: employee.name, action: "created" });
      }
    }
    
    else if (classification.category === "goals") {
      // Parse goals
      const parseResponse = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: `Extract employee goals. Known employees: ${employeeNames.join(", ")}

Return JSON array:
[{
  "name": "Employee Name" or null (if goal applies to all),
  "title": "Goal title",
  "description": "Goal description" or null,
  "status": "Not Started" | "In Progress" | "Completed",
  "progress": 0-100
}]`
            },
            { role: "user", content: text }
          ],
          temperature: 0.2,
        }),
      });

      const parseData = await parseResponse.json();
      const parsed = extractJSON(parseData.choices[0].message.content);

      for (const entry of parsed) {
        const employee = entry.name ? employees.find((emp: any) => 
          emp.name.toLowerCase().includes(entry.name.toLowerCase()) ||
          entry.name.toLowerCase().includes(emp.name.toLowerCase())
        ) : null;

        if (entry.name && !employee) continue;

        const targetEmployees = employee ? [employee] : employees;

        for (const emp of targetEmployees) {
          const goalData = {
            employeeId: emp.id,
            title: entry.title,
            description: entry.description,
            status: entry.status || "Not Started",
            progress: entry.progress || 0,
          };

          const id = crypto.randomUUID();
          await kv.set(`goal:${id}`, { ...goalData, id });
          results.push({ type: "goal", employee: emp.name, action: "created", title: entry.title });
        }
      }
    }
    
    else if (classification.category === "work") {
      // Parse work items
      const parseResponse = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: `Extract work items/tasks. Known employees: ${employeeNames.join(", ")}

Return JSON array:
[{
  "name": "Employee Name" or null (if applies to all),
  "title": "Work item title",
  "priority": "High" | "Medium" | "Low",
  "status": "Not Started" | "In Progress" | "Completed",
  "notes": "Additional notes" or null
}]`
            },
            { role: "user", content: text }
          ],
          temperature: 0.2,
        }),
      });

      const parseData = await parseResponse.json();
      const parsed = extractJSON(parseData.choices[0].message.content);

      for (const entry of parsed) {
        const employee = entry.name ? employees.find((emp: any) => 
          emp.name.toLowerCase().includes(entry.name.toLowerCase()) ||
          entry.name.toLowerCase().includes(emp.name.toLowerCase())
        ) : null;

        if (entry.name && !employee) continue;

        const targetEmployees = employee ? [employee] : employees;

        for (const emp of targetEmployees) {
          const workData = {
            employeeId: emp.id,
            title: entry.title,
            priority: entry.priority || "Medium",
            status: entry.status || "Not Started",
            notes: entry.notes,
          };

          const id = crypto.randomUUID();
          await kv.set(`work:${id}`, { ...workData, id });
          results.push({ type: "work", employee: emp.name, action: "created", title: entry.title });
        }
      }
    }
    
    else if (classification.category === "structure") {
      // Parse daily structure - apply to specific employee or all
      const parseResponse = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: `Extract daily structure/routine. Known employees: ${employeeNames.join(", ")}

Return JSON:
{
  "name": "Employee Name" or null (if applies to all),
  "structure": "Full daily structure text (formatted nicely)"
}`
            },
            { role: "user", content: text }
          ],
          temperature: 0.3,
        }),
      });

      const parseData = await parseResponse.json();
      const parsed = extractJSON(parseData.choices[0].message.content);

      const employee = parsed.name ? employees.find((emp: any) => 
        emp.name.toLowerCase().includes(parsed.name.toLowerCase()) ||
        parsed.name.toLowerCase().includes(emp.name.toLowerCase())
      ) : null;

      const targetEmployees = employee ? [employee] : employees;

      for (const emp of targetEmployees) {
        await kv.set(`employee:${emp.id}`, { ...emp, dailyStructure: parsed.structure });
        results.push({ type: "structure", employee: emp.name, action: "updated" });
      }
    }

    return c.json({
      success: true,
      category: classification.category,
      confidence: classification.confidence,
      reason: classification.reason,
      results,
      message: `Processed ${results.length} item(s) as ${classification.category}`
    });

  } catch (error) {
    console.error("❌ Error in ai-smart-entry:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Primes (per employee)
app.get("/make-server-cdccf443/primes", async (c) => {
  try {
    const primes = await kv.getByPrefix("prime:");
    return c.json(primes || []);
  } catch (error) {
    console.log("Error fetching primes:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.post("/make-server-cdccf443/primes", async (c) => {
  try {
    const prime = await c.req.json();
    const id = prime.id || crypto.randomUUID();
    const data = { ...prime, id };
    await kv.set(`prime:${id}`, data);
    return c.json(data);
  } catch (error) {
    console.log("Error creating prime:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.put("/make-server-cdccf443/primes/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const updates = await c.req.json();
    const existing = await kv.get(`prime:${id}`);
    if (!existing) return c.json({ error: "Prime not found" }, 404);
    const updated = { ...existing, ...updates, id };
    await kv.set(`prime:${id}`, updated);
    return c.json(updated);
  } catch (error) {
    console.log("Error updating prime:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.delete("/make-server-cdccf443/primes/:id", async (c) => {
  try {
    const id = c.req.param("id");
    await kv.del(`prime:${id}`);
    return c.json({ success: true });
  } catch (error) {
    console.log("Error deleting prime:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Chasing Programs (per employee)
app.get("/make-server-cdccf443/chasing-programs", async (c) => {
  try {
    const programs = await kv.getByPrefix("chasing-program:");
    return c.json(programs || []);
  } catch (error) {
    console.log("Error fetching chasing programs:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.post("/make-server-cdccf443/chasing-programs", async (c) => {
  try {
    const program = await c.req.json();
    const id = program.id || crypto.randomUUID();
    const data = { ...program, id };
    await kv.set(`chasing-program:${id}`, data);
    return c.json(data);
  } catch (error) {
    console.log("Error creating chasing program:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.put("/make-server-cdccf443/chasing-programs/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const updates = await c.req.json();
    const existing = await kv.get(`chasing-program:${id}`);
    if (!existing) return c.json({ error: "Program not found" }, 404);
    const updated = { ...existing, ...updates, id };
    await kv.set(`chasing-program:${id}`, updated);
    return c.json(updated);
  } catch (error) {
    console.log("Error updating chasing program:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.delete("/make-server-cdccf443/chasing-programs/:id", async (c) => {
  try {
    const id = c.req.param("id");
    await kv.del(`chasing-program:${id}`);
    return c.json({ success: true });
  } catch (error) {
    console.log("Error deleting chasing program:", error);
    return c.json({ error: String(error) }, 500);
  }
});

// Active Programs (per employee)
app.get("/make-server-cdccf443/active-programs", async (c) => {
  try {
    const programs = await kv.getByPrefix("active-program:");
    return c.json(programs || []);
  } catch (error) {
    console.log("Error fetching active programs:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.post("/make-server-cdccf443/active-programs", async (c) => {
  try {
    const program = await c.req.json();
    const id = program.id || crypto.randomUUID();
    const data = { ...program, id };
    await kv.set(`active-program:${id}`, data);
    return c.json(data);
  } catch (error) {
    console.log("Error creating active program:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.put("/make-server-cdccf443/active-programs/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const updates = await c.req.json();
    const existing = await kv.get(`active-program:${id}`);
    if (!existing) return c.json({ error: "Active program not found" }, 404);
    const updated = { ...existing, ...updates, id };
    await kv.set(`active-program:${id}`, updated);
    return c.json(updated);
  } catch (error) {
    console.log("Error updating active program:", error);
    return c.json({ error: String(error) }, 500);
  }
});

app.delete("/make-server-cdccf443/active-programs/:id", async (c) => {
  try {
    const id = c.req.param("id");
    await kv.del(`active-program:${id}`);
    return c.json({ success: true });
  } catch (error) {
    console.log("Error deleting active program:", error);
    return c.json({ error: String(error) }, 500);
  }
});

Deno.serve(app.fetch);