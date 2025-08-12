========================
CODE SNIPPETS
========================
TITLE: Implement Request Handlers with Low-Level Server
DESCRIPTION: Utilize the low-level Server class for advanced control, allowing direct registration of request handlers for specific schemas. This example demonstrates setting up handlers for listing and getting prompts using StdioServerTransport.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  ListPromptsRequestSchema,
  GetPromptRequestSchema
} from "@modelcontextprotocol/sdk/types.js";

const server = new Server(
  {
    name: "example-server",
    version: "1.0.0"
  },
  {
    capabilities: {
      prompts: {}
    }
  }
);

server.setRequestHandler(ListPromptsRequestSchema, async () => {
  return {
    prompts: [{
      name: "example-prompt",
      description: "An example prompt template",
      arguments: [{
        name: "arg1",
        description: "Example argument",
        required: true
      }]
    }]
  };
});

server.setRequestHandler(GetPromptRequestSchema, async (request) => {
  if (request.params.name !== "example-prompt") {
    throw new Error("Unknown prompt");
  }
  return {
    description: "Example prompt",
    messages: [{
      role: "user",
      content: {
        type: "text",
        text: "Example prompt text"
      }
    }]
  };
});

const transport = new StdioServerTransport();
await server.connect(transport);
```

---

TITLE: Echo Server Example (MCP SDK)
DESCRIPTION: An example of building an Echo Server using the `@modelcontextprotocol/sdk/server/mcp.js` library. It registers an 'echo' resource, an 'echo' tool, and an 'echo' prompt, demonstrating how to define their schemas, descriptions, and handler functions.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

const server = new McpServer({
  name: "echo-server",
  version: "1.0.0"
});

server.registerResource(
  "echo",
  new ResourceTemplate("echo://{message}", { list: undefined }),
  {
    title: "Echo Resource",
    description: "Echoes back messages as resources"
  },
  async (uri, { message }) => ({
    contents: [{
      uri: uri.href,
      text: `Resource echo: ${message}`
    }]
  })
);

server.registerTool(
  "echo",
  {
    title: "Echo Tool",
    description: "Echoes back the provided message",
    inputSchema: { message: z.string() }
  },
  async ({ message }) => ({
    content: [{ type: "text", text: `Tool echo: ${message}` }]
  })
);

server.registerPrompt(
  "echo",
  {
    title: "Echo Prompt",
    description: "Creates a prompt to process a message",
    argsSchema: { message: z.string() }
  },
  ({ message }) => ({
    messages: [{
      role: "user",
      content: {
        type: "text",
        text: `Please process this message: ${message}`
      }
    }]
  })
);
```

---

TITLE: Server-side Elicitation Example
DESCRIPTION: Demonstrates how an MCP server can request additional information from users using the `elicitInput` method. It includes defining a schema for the requested input and handling user responses to guide interactive workflows.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
server.tool(
  "book-restaurant",
  {
    restaurant: z.string(),
    date: z.string(),
    partySize: z.number()
  },
  async ({ restaurant, date, partySize }) => {
    // Check availability
    const available = await checkAvailability(restaurant, date, partySize);

    if (!available) {
      // Ask user if they want to try alternative dates
      const result = await server.server.elicitInput({
        message: `No tables available at ${restaurant} on ${date}. Would you like to check alternative dates?`,
        requestedSchema: {
          type: "object",
          properties: {
            checkAlternatives: {
              type: "boolean",
              title: "Check alternative dates",
              description: "Would you like me to check other dates?"
            },
            flexibleDates: {
              type: "string",
              title: "Date flexibility",
              description: "How flexible are your dates?",
              enum: ["next_day", "same_week", "next_week"],
              enumNames: ["Next day", "Same week", "Next week"]
            }
          },
          required: ["checkAlternatives"]
        }
      });

      if (result.action === "accept" && result.content?.checkAlternatives) {
        const alternatives = await findAlternatives(
          restaurant,
          date,
          partySize,
          result.content.flexibleDates as string
        );
        return {
          content: [{
            type: "text",
            text: `Found these alternatives: ${alternatives.join(", ")}`
          }]
        };
      }

      return {
        content: [{
          type: "text",
          text: "No booking made. Original date not available."
        }]
      };
    }

    // Book the table
    await makeBooking(restaurant, date, partySize);
    return {
      content: [{
        type: "text",
        text: `Booked table for ${partySize} at ${restaurant} on ${date}`
      }]
    };
  }
);

```

---

TITLE: Install MCP TypeScript SDK
DESCRIPTION: Installs the @modelcontextprotocol/sdk package using npm. Requires Node.js v18.x or higher.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: bash
CODE:

```
npm install @modelcontextprotocol/sdk
```

---

TITLE: MCP Client SDK Operations
DESCRIPTION: Provides examples of using the Model Context Protocol (MCP) client SDK to establish a connection, manage prompts, access resources, and invoke tools. This covers essential client-side interactions with an MCP server.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: apidoc
CODE:

```
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

// Establish a client transport connection
const transport = new StdioClientTransport({
  command: "node",
  args: ["server.js"]
});

// Initialize the MCP client
const client = new Client({
  name: "example-client",
  version: "1.0.0"
});

// Connect the client to the transport
await client.connect(transport);

// --- Prompt Management ---
// List available prompts on the server
const prompts = await client.listPrompts();

// Retrieve a specific prompt with arguments
const prompt = await client.getPrompt({
  name: "example-prompt",
  arguments: {
    arg1: "value"
  }
});

// --- Resource Access ---
// List resources available on the server
const resources = await client.listResources();

// Read the content of a specific resource by URI
const resource = await client.readResource({
  uri: "file:///example.txt"
});

// --- Tool Invocation ---
// Call a specific tool with arguments
const result = await client.callTool({
  name: "example-tool",
  arguments: {
    arg1: "value"
  }
});

```

---

TITLE: Stateless MCP Server Setup (Express.js)
DESCRIPTION: Configures an Express.js application to handle Model Context Protocol (MCP) requests in a stateless manner. Each request creates new transport and server instances for isolation. Includes error handling for requests and defines responses for unsupported HTTP methods (GET, DELETE).

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
const app = express();
app.use(express.json());

app.post('/mcp', async (req: Request, res: Response) => {
  // In stateless mode, create a new instance of transport and server for each request
  // to ensure complete isolation. A single instance would cause request ID collisions
  // when multiple clients connect concurrently.

  try {
    const server = getServer();
    const transport: StreamableHTTPServerTransport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });
    res.on('close', () => {
      console.log('Request closed');
      transport.close();
      server.close();
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error('Error handling MCP request:', error);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: '2.0',
        error: {
          code: -32603,
          message: 'Internal server error',
        },
        id: null,
      });
    }
  }
});

// SSE notifications not supported in stateless mode
app.get('/mcp', async (req: Request, res: Response) => {
  console.log('Received GET MCP request');
  res.writeHead(405).end(JSON.stringify({
    jsonrpc: "2.0",
    error: {
      code: -32000,
      message: "Method not allowed."
    },
    id: null
  }));
});

// Session termination not needed in stateless mode
app.delete('/mcp', async (req: Request, res: Response) => {
  console.log('Received DELETE MCP request');
  res.writeHead(405).end(JSON.stringify({
    jsonrpc: "2.0",
    error: {
      code: -32000,
      message: "Method not allowed."
    },
    id: null
  }));
});

// Start the server
const PORT = 3000;
setupServer().then(() => {
  app.listen(PORT, (error) => {
    if (error) {
      console.error('Failed to start server:', error);
      process.exit(1);
    }
    console.log(`MCP Stateless Streamable HTTP Server listening on port ${PORT}`);
  });
}).catch(error => {
  console.error('Failed to set up the server:', error);
  process.exit(1);
});

```

---

TITLE: Dynamically Manage Server Resources with MCP SDK
DESCRIPTION: This example shows how to dynamically add, remove, or update tools and resources on an MCP server after initial connection. It highlights managing tool availability based on authentication state changes, using `zod` for schema validation.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

const server = new McpServer({
  name: "Dynamic Example",
  version: "1.0.0"
});

const listMessageTool = server.tool(
  "listMessages",
  { channel: z.string() },
  async ({ channel }) => ({ // Assuming listMessages is a defined async function
    content: [{ type: "text", text: await listMessages(channel) }]
  })
);

const putMessageTool = server.tool(
  "putMessage",
  { channel: z.string(), message: z.string() },
  async ({ channel, message }) => ({ // Assuming putMessage is a defined async function
    content: [{ type: "text", text: await putMessage(channel, message) }]
  })
);
// Until we upgrade auth, `putMessage` is disabled (won't show up in listTools)
putMessageTool.disable()

const upgradeAuthTool = server.tool(
  "upgradeAuth",
  { permission: z.enum(["write", "admin"])},
  // Any mutations here will automatically emit `listChanged` notifications
  async ({ permission }) => {
    // Assuming upgradeAuthAndStoreToken is a defined async function
    const { ok, err, previous } = await upgradeAuthAndStoreToken(permission)
    if (!ok) return {content: [{ type: "text", text: `Error: ${err}` }]}

    // If we previously had read-only access, 'putMessage' is now available
    if (previous === "read") {
      putMessageTool.enable()
    }

    if (permission === 'write') {
      // If we've just upgraded to 'write' permissions, we can still call 'upgradeAuth'
      // but can only upgrade to 'admin'.
      upgradeAuthTool.update({
        paramSchema: { permission: z.enum(["admin"]) }, // change validation rules
      })
    } else {
      // If we're now an admin, we no longer have anywhere to upgrade to, so fully remove that tool
      upgradeAuthTool.remove()
    }
  }
)

// Connect as normal
// Assuming StdioServerTransport is imported and available
// const transport = new StdioServerTransport();
// await server.connect(transport);
```

---

TITLE: Register Simple Tool with Parameters
DESCRIPTION: Registers a tool that performs a specific computation based on provided input parameters. This example shows a BMI calculator tool that expects 'weightKg' and 'heightM' as numbers and returns the calculated BMI. It defines an input schema for validation.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
server.registerTool(
  "calculate-bmi",
  {
    title: "BMI Calculator",
    description: "Calculate Body Mass Index",
    inputSchema: {
      weightKg: z.number(),
      heightM: z.number()
    }
  },
  async ({ weightKg, heightM }) => ({
    content: [{
      type: "text",
      text: String(weightKg / (heightM * heightM))
    }]
  })
);
```

---

TITLE: Server Backwards Compatibility: Streamable HTTP and SSE
DESCRIPTION: Illustrates a TypeScript server setup using Express that handles both modern `StreamableHTTPServerTransport` requests and legacy `SSEServerTransport` requests. It manages separate endpoints and session handling for each transport type.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
import express from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";

const server = new McpServer({
  name: "backwards-compatible-server",
  version: "1.0.0"
});

// ... set up server resources, tools, and prompts ...

const app = express();
app.use(express.json());

// Store transports for each session type
const transports = {
  streamable: {} as Record<string, StreamableHTTPServerTransport>,
  sse: {} as Record<string, SSEServerTransport>
};

// Modern Streamable HTTP endpoint
app.all('/mcp', async (req, res) => {
  // Handle Streamable HTTP transport for modern clients
  // Implementation as shown in the "With Session Management" example
  // ...
});

// Legacy SSE endpoint for older clients
app.get('/sse', async (req, res) => {
  // Create SSE transport for legacy clients
  const transport = new SSEServerTransport('/messages', res);
  transports.sse[transport.sessionId] = transport;

  res.on("close", () => {
    delete transports.sse[transport.sessionId];
  });

  await server.connect(transport);
});

// Legacy message endpoint for older clients
app.post('/messages', async (req, res) => {
  const sessionId = req.query.sessionId as string;
  const transport = transports.sse[sessionId];
  if (transport) {
    await transport.handlePostMessage(req, res, req.body);
  } else {
    res.status(400).send('No transport found for sessionId');
  }
});

app.listen(3000);
```

---

TITLE: Get Display Name for Tool/Resource
DESCRIPTION: Utilizes a utility function to retrieve the appropriate display name for a tool or resource, respecting the precedence of `title`, `annotations.title`, and `name`.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
import { getDisplayName } from "@modelcontextprotocol/sdk/shared/metadataUtils.js";

// Automatically handles the precedence: title → annotations.title → name
const displayName = getDisplayName(tool);

```

---

TITLE: Register Async Tool with External API Call
DESCRIPTION: Registers an asynchronous tool that interacts with an external API to fetch data. This weather fetcher tool takes a city name as input and makes a GET request to a weather API, returning the response text. It demonstrates handling asynchronous operations and external dependencies.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
server.registerTool(
  "fetch-weather",
  {
    title: "Weather Fetcher",
    description: "Get weather data for a city",
    inputSchema: { city: z.string() }
  },
  async ({ city }) => {
    const response = await fetch(`https://api.weather.com/${city}`);
    const data = await response.text();
    return {
      content: [{ type: "text", text: data }]
    };
  }
);
```

---

TITLE: Initialize McpServer
DESCRIPTION: Shows the basic initialization of an McpServer instance with a name and version.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
const server = new McpServer({
  name: "my-app",
  version: "1.0.0"
});
```

---

TITLE: Create MCP Server with Calculator Tool and Greeting Resource
DESCRIPTION: Demonstrates creating a basic MCP server using TypeScript. It registers an 'add' tool and a dynamic 'greeting' resource, then connects to a stdio transport.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

// Create an MCP server
const server = new McpServer({
  name: "demo-server",
  version: "1.0.0"
});

// Add an addition tool
server.registerTool(
  "add",
  {
    title: "Addition Tool",
    description: "Add two numbers",
    inputSchema: { a: z.number(), b: z.number() }
  },
  async ({ a, b }) => ({
    content: [{ type: "text", text: String(a + b) }]
  })
);

// Add a dynamic greeting resource
server.registerResource(
  "greeting",
  new ResourceTemplate("greeting://{name}", { list: undefined }),
  {
    title: "Greeting Resource",      // Display name for UI
    description: "Dynamic greeting generator"
  },
  async (uri, { name }) => ({
    contents: [{
      uri: uri.href,
      text: `Hello, ${name}!`
    }]
  })
);

// Start receiving messages on stdin and sending messages on stdout
const transport = new StdioServerTransport();
await server.connect(transport);
```

---

TITLE: Register Prompts with Arguments and Completions
DESCRIPTION: Demonstrates how to register prompts using the SDK, including defining argument schemas with validation and context-aware completion logic for dynamic suggestions.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
import { completable } from "@modelcontextprotocol/sdk/server/completable.js";
import { z } from "zod"; // Assuming zod is used for schema definition

// Prompt for code review
server.registerPrompt(
  "review-code",
  {
    title: "Code Review",
    description: "Review code for best practices and potential issues",
    argsSchema: { code: z.string() }
  },
  ({ code }) => ({
    messages: [{
      role: "user",
      content: {
        type: "text",
        text: `Please review this code:\n\n${code}`
      }
    }]
  })
);

// Prompt with context-aware completion for department and name
server.registerPrompt(
  "team-greeting",
  {
    title: "Team Greeting",
    description: "Generate a greeting for team members",
    argsSchema: {
      department: completable(z.string(), (value) => {
        // Department suggestions
        return ["engineering", "sales", "marketing", "support"].filter(d => d.startsWith(value));
      }),
      name: completable(z.string(), (value, context) => {
        // Name suggestions based on selected department
        const department = context?.arguments?.["department"];
        if (department === "engineering") {
          return ["Alice", "Bob", "Charlie"].filter(n => n.startsWith(value));
        } else if (department === "sales") {
          return ["David", "Eve", "Frank"].filter(n => n.startsWith(value));
        } else if (department === "marketing") {
          return ["Grace", "Henry", "Iris"].filter(n => n.startsWith(value));
        }
        return ["Guest"].filter(n => n.startsWith(value));
      })
    }
  },
  ({ department, name }) => ({
    messages: [{
      role: "assistant",
      content: {
        type: "text",
        text: `Hello ${name}, welcome to the ${department} team!`
      }
    }]
  })
);

```

---

TITLE: Request Argument Completions from Client
DESCRIPTION: Shows how a client can request suggestions for prompt or resource arguments by providing the argument name, partial value, and optional context.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
// Request completions for any argument
const result = await client.complete({
  ref: {
    type: "ref/prompt",  // or "ref/resource"
    name: "example"      // or uri: "template://..."
  },
  argument: {
    name: "argumentName",
    value: "partial"     // What the user has typed so far
  },
  context: {             // Optional: Include previously resolved arguments
    arguments: {
      previousArg: "value"
    }
  }
});

```

---

TITLE: Set up MCP Server with Session Management in TypeScript
DESCRIPTION: Demonstrates how to create a stateful MCP server using session management with Express.js. It handles initialization, session reuse, and request routing, relying on the @modelcontextprotocol/sdk for MCP functionality.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
import express from "express";
import { randomUUID } from "node:crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js"

const app = express();
app.use(express.json());

// Map to store transports by session ID
const transports: { [sessionId: string]: StreamableHTTPServerTransport } = {};

// Handle POST requests for client-to-server communication
app.post('/mcp', async (req, res) => {
  // Check for existing session ID
  const sessionId = req.headers['mcp-session-id'] as string | undefined;
  let transport: StreamableHTTPServerTransport;

  if (sessionId && transports[sessionId]) {
    // Reuse existing transport
    transport = transports[sessionId];
  } else if (!sessionId && isInitializeRequest(req.body)) {
    // New initialization request
    transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: () => randomUUID(),
      onsessioninitialized: (sessionId) => {
        // Store the transport by session ID
        transports[sessionId] = transport;
      },
      // DNS rebinding protection is disabled by default for backwards compatibility. If you are running this server
      // locally, make sure to set:
      // enableDnsRebindingProtection: true,
      // allowedHosts: ['127.0.0.1'],
    });

    // Clean up transport when closed
    transport.onclose = () => {
      if (transport.sessionId) {
        delete transports[transport.sessionId];
      }
    };
    const server = new McpServer({
      name: "example-server",
      version: "1.0.0"
    });

    // ... set up server resources, tools, and prompts ...

    // Connect to the MCP server
    await server.connect(transport);
  } else {
    // Invalid request
    res.status(400).json({
      jsonrpc: '2.0',
      error: {
        code: -32000,
        message: 'Bad Request: No valid session ID provided',
      },
      id: null,
    });
    return;
  }

  // Handle the request
  await transport.handleRequest(req, res, req.body);
});

// Reusable handler for GET and DELETE requests
const handleSessionRequest = async (req: express.Request, res: express.Response) => {
  const sessionId = req.headers['mcp-session-id'] as string | undefined;
  if (!sessionId || !transports[sessionId]) {
    res.status(400).send('Invalid or missing session ID');
    return;
  }

  const transport = transports[sessionId];
  await transport.handleRequest(req, res);
};

// Handle GET requests for server-to-client notifications via SSE
app.get('/mcp', handleSessionRequest);

// Handle DELETE requests for session termination
app.delete('/mcp', handleSessionRequest);

app.listen(3000);

```

---

TITLE: TypeScript MCP Server with LLM Sampling for Summarization
DESCRIPTION: Sets up an MCP server in TypeScript, registers a 'summarize' tool that uses LLM sampling via `createMessage` to process text. It demonstrates how to define input schemas and handle LLM responses for summarization.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
import {
  McpServer,
} from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  StdioServerTransport,
} from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const mcpServer = new McpServer({
  name: "tools-with-sample-server",
  version: "1.0.0",
});

// Tool that uses LLM sampling to summarize any text
mcpServer.registerTool(
  "summarize",
  {
    description: "Summarize any text using an LLM",
    inputSchema: {
      text: z.string().describe("Text to summarize"),
    },
  },
  async ({ text }) => {
    // Call the LLM through MCP sampling
    const response = await mcpServer.server.createMessage({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Please summarize the following text concisely:\n\n${text}`,
          },
        },
      ],
      maxTokens: 500,
    });

    return {
      content: [
        {
          type: "text",
          text: response.content.type === "text" ? response.content.text : "Unable to generate summary",
        },
      ],
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await mcpServer.connect(transport);
  console.log("MCP server is running...");
}

main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});

```

---

TITLE: Register Tool Returning ResourceLinks
DESCRIPTION: Registers a tool that returns references to other resources instead of embedding their content directly. This 'List Files' tool takes a pattern, finds matching files, and returns them as 'resource_link' types with URIs, names, MIME types, and descriptions. This is efficient for large files or many resources.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
server.registerTool(
  "list-files",
  {
    title: "List Files",
    description: "List project files",
    inputSchema: { pattern: z.string() }
  },
  async ({ pattern }) => ({
    content: [
      { type: "text", text: `Found files matching "${pattern}":` },
      // ResourceLinks let tools return references without file content
      {
        type: "resource_link",
        uri: "file:///project/README.md",
        name: "README.md",
        mimeType: "text/markdown",
        description: 'A README file'
      },
      {
        type: "resource_link",
        uri: "file:///project/src/index.ts",
        name: "index.ts",
        mimeType: "text/typescript",
        description: 'An index file'
      }
    ]
  })
);
```

---

TITLE: Handle Tool Title Precedence
DESCRIPTION: Illustrates how to set display titles for tools using the `title` field or `annotations.title`, and how the SDK prioritizes these values.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
// Using registerTool (recommended)
server.registerTool("my_tool", {
  title: "My Tool",              // This title takes precedence
  annotations: {
    title: "Annotation Title"    // This is ignored if title is set
  }
}, handler);

// Using tool with annotations (older API)
server.tool("my_tool", "description", {
  title: "Annotation Title"      // This is used as title
}, handler);

```

---

TITLE: Explore SQLite Database with MCP SDK
DESCRIPTION: This snippet demonstrates how to integrate a SQLite database with the MCP SDK. It registers tools for querying the database and retrieving its schema, using `sqlite3` and `promisify` for asynchronous operations.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import sqlite3 from "sqlite3";
import { promisify } from "util";
import { z } from "zod";

const server = new McpServer({
  name: "sqlite-explorer",
  version: "1.0.0"
});

// Helper to create DB connection
const getDb = () => {
  const db = new sqlite3.Database("database.db");
  return {
    all: promisify<string, any[]>(db.all.bind(db)),
    close: promisify(db.close.bind(db))
  };
};

server.registerResource(
  "schema",
  "schema://main",
  {
    title: "Database Schema",
    description: "SQLite database schema",
    mimeType: "text/plain"
  },
  async (uri) => {
    const db = getDb();
    try {
      const tables = await db.all(
        "SELECT sql FROM sqlite_master WHERE type='table'"
      );
      return {
        contents: [{
          uri: uri.href,
          text: tables.map((t: {sql: string}) => t.sql).join("\n")
        }]
      };
    } finally {
      await db.close();
    }
  }
);

server.registerTool(
  "query",
  {
    title: "SQL Query",
    description: "Execute SQL queries on the database",
    inputSchema: { sql: z.string() }
  },
  async ({ sql }) => {
    const db = getDb();
    try {
      const results = await db.all(sql);
      return {
        content: [{
          type: "text",
          text: JSON.stringify(results, null, 2)
        }]
      };
    } catch (err: unknown) {
      const error = err as Error;
      return {
        content: [{
          type: "text",
          text: `Error: ${error.message}`
        }],
        isError: true
      };
    } finally {
      await db.close();
    }
  }
);
```

---

TITLE: Connect MCP Server to Stdio Transport in TypeScript
DESCRIPTION: Shows the essential steps to connect an MCP server instance to a `StdioServerTransport` for command-line communication. This is a common pattern for integrating MCP servers with CLI tools.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
import {
  McpServer,
} from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  StdioServerTransport,
} from "@modelcontextprotocol/sdk/server/stdio.js";

const server = new McpServer({
  name: "example-server",
  version: "1.0.0"
});

// ... set up server resources, tools, and prompts ...

const transport = new StdioServerTransport();
await server.connect(transport);

```

---

TITLE: Register Static Resource
DESCRIPTION: Registers a static resource with a server, providing data via a fixed URI. This resource is intended for data exposure without side effects. It takes a resource name, URI, metadata, and an async function to fetch its content.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
server.registerResource(
  "config",
  "config://app",
  {
    title: "Application Config",
    description: "Application configuration data",
    mimeType: "text/plain"
  },
  async (uri) => ({
    contents: [{
      uri: uri.href,
      text: "App configuration here"
    }]
  })
);
```

---

TITLE: Register Resource with Context-Aware Completion
DESCRIPTION: Registers a resource with advanced completion logic for its URI parameters. This allows for intelligent suggestions based on context, such as filtering repository names based on the owner. It uses ResourceTemplate with a 'complete' option for parameter-specific completion functions.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
server.registerResource(
  "repository",
  new ResourceTemplate("github://repos/{owner}/{repo}", {
    list: undefined,
    complete: {
      // Provide intelligent completions based on previously resolved parameters
      repo: (value, context) => {
        if (context?.arguments?.["owner"] === "org1") {
          return ["project1", "project2", "project3"].filter(r => r.startsWith(value));
        }
        return ["default-repo"].filter(r => r.startsWith(value));
      }
    }
  }),
  {
    title: "GitHub Repository",
    description: "Repository information"
  },
  async (uri, { owner, repo }) => ({
    contents: [{
      uri: uri.href,
      text: `Repository: ${owner}/${repo}`
    }]
  })
);
```

---

TITLE: Register Dynamic Resource with Parameters
DESCRIPTION: Registers a dynamic resource that can be accessed via a templated URI, allowing for parameterized data retrieval. It supports URI templates with placeholders like {userId}. The registration includes metadata and an async function that receives the URI and extracted parameters.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
server.registerResource(
  "user-profile",
  new ResourceTemplate("users://{userId}/profile", { list: undefined }),
  {
    title: "User Profile",
    description: "User profile information"
  },
  async (uri, { userId }) => ({
    contents: [{
      uri: uri.href,
      text: `Profile data for user ${userId}`
    }]
  })
);
```

---

TITLE: Client-side Elicitation Handling
DESCRIPTION: Illustrates how an MCP client handles elicitation requests from the server. This involves implementing a user interface function (`getInputFromUser`) to gather input and registering a request handler for elicitation events.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
// This is a placeholder - implement based on your UI framework
async function getInputFromUser(message: string, schema: any): Promise<{
  action: "accept" | "decline" | "cancel";
  data?: Record<string, any>;
}> {
  // This should be implemented depending on the app
  throw new Error("getInputFromUser must be implemented for your platform");
}

client.setRequestHandler(ElicitRequestSchema, async (request) => {
  const userResponse = await getInputFromUser(
    request.params.message,
    request.params.requestedSchema
  );

  return {
    action: userResponse.action,
    content: userResponse.action === "accept" ? userResponse.data : undefined
  };
});

```

---

TITLE: Configure DNS Rebinding Protection
DESCRIPTION: Demonstrates how to enable and configure DNS rebinding protection for the Streamable HTTP transport. This is crucial for security, especially when running servers locally. It involves setting `enableDnsRebindingProtection` and providing lists of `allowedHosts` and `allowedOrigins`.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
const transport = new StreamableHTTPServerTransport({
  sessionIdGenerator: () => randomUUID(),
  enableDnsRebindingProtection: true,

  allowedHosts: ['127.0.0.1', ...],
  allowedOrigins: ['https://yourdomain.com', 'https://www.yourdomain.com']
});
```

---

TITLE: Client Backwards Compatibility: Streamable HTTP and SSE
DESCRIPTION: Shows a TypeScript client implementation that attempts to connect using the modern `StreamableHTTPClientTransport` and falls back to the older `SSEClientTransport` if the first attempt fails. This ensures compatibility with both transport types.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";

let client: Client|undefined = undefined
const baseUrl = new URL(url);

try {
  client = new Client({
    name: 'streamable-http-client',
    version: '1.0.0'
  });
  const transport = new StreamableHTTPClientTransport(
    new URL(baseUrl)
  );
  await client.connect(transport);
  console.log("Connected using Streamable HTTP transport");
} catch (error) {
  // If that fails with a 4xx error, try the older SSE transport
  console.log("Streamable HTTP connection failed, falling back to SSE transport");
  client = new Client({
    name: 'sse-client',
    version: '1.0.0'
  });
  const sseTransport = new SSEClientTransport(baseUrl);
  await client.connect(sseTransport);
  console.log("Connected using SSE transport");
}
```

---

TITLE: Proxy OAuth Requests Upstream with TypeScript
DESCRIPTION: Demonstrates how to configure a Model Context Protocol server to proxy OAuth requests to an external authorization provider. It shows setting up `ProxyOAuthServerProvider` with endpoint URLs and custom verification logic, then integrating it with the `mcpAuthRouter`.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
import express from 'express';
import { ProxyOAuthServerProvider } from '@modelcontextprotocol/sdk/server/auth/providers/proxyProvider.js';
import { mcpAuthRouter } from '@modelcontextprotocol/sdk/server/auth/router.js';

const app = express();

const proxyProvider = new ProxyOAuthServerProvider({
    endpoints: {
        authorizationUrl: "https://auth.external.com/oauth2/v1/authorize",
        tokenUrl: "https://auth.external.com/oauth2/v1/token",
        revocationUrl: "https://auth.external.com/oauth2/v1/revoke",
    },
    verifyAccessToken: async (token) => {
        return {
            token,
            clientId: "123",
            scopes: ["openid", "email", "profile"],
        }
    },
    getClient: async (client_id) => {
        return {
            client_id,
            redirect_uris: ["http://localhost:3000/callback"],
        }
    }
})

app.use(mcpAuthRouter({
    provider: proxyProvider,
    issuerUrl: new URL("http://auth.external.com"),
    baseUrl: new URL("http://mcp.example.com"),
    serviceDocumentationUrl: new URL("https://docs.example.com/"),
}))
```

---

TITLE: Enable Notification Debouncing with McpServer
DESCRIPTION: Configure the McpServer to debounce specific notification methods, coalescing rapid calls into a single message to reduce network traffic. This feature is opt-in and automatically bypassed for notifications containing unique parameters to prevent data loss.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

const server = new McpServer(
  {
    name: "efficient-server",
    version: "1.0.0"
  },
  {
    // Enable notification debouncing for specific methods
    debouncedNotificationMethods: [
      'notifications/tools/list_changed',
      'notifications/resources/list_changed',
      'notifications/prompts/list_changed'
    ]
  }
);

// Now, any rapid changes to tools, resources, or prompts will result
// in a single, consolidated notification for each type.
server.registerTool("tool1", ...).disable();
server.registerTool("tool2", ...).disable();
server.registerTool("tool3", ...).disable();
// Only one 'notifications/tools/list_changed' is sent.
```

---

TITLE: Configure CORS for MCP Browser Clients in TypeScript
DESCRIPTION: Details how to configure Cross-Origin Resource Sharing (CORS) for browser-based MCP clients. It specifies exposing the `Mcp-Session-Id` header, which is crucial for session management and client-server communication.

SOURCE: https://modelcontextprotocol.io/modelcontextprotocol/typescript-sdk/refs/heads/main/README

LANGUAGE: typescript
CODE:

```
import cors from 'cors';

// Add CORS middleware before your MCP routes
app.use(cors({
  origin: '*', // Configure appropriately for production, for example:
  // origin: ['https://your-remote-domain.com', 'https://your-other-remote-domain.com'],
  exposedHeaders: ['Mcp-Session-Id'],
  allowedHeaders: ['Content-Type', 'mcp-session-id'],
}));

```
