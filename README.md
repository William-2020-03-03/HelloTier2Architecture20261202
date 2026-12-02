# RC AI Tier2 Hello World

这个本地 Demo 演示两条链路。打开 `/ai` 时，Maximus 返回 Razor HTML，Angular App Shell 在浏览器里加载 General AI，再由 General AI 挂载 Sidebar。Sidebar 随后通过 Maximus 请求后端，显示 `Hello World`。

## 六个项目

| 项目 | 作用 |
| --- | --- |
| `Maximus.Protege` | 提供页面、前端模块和 Sidebar Server 的 Swagger 地址配置。由 Radix.Maximus 读取。 |
| `Radix.Maximus` | ASP.NET Core MVC 宿主。返回带 `<app-root>` 的 Razor HTML、提供前端 JS，并转发 API。 |
| `Angular.AppShell` | 挂到 `<app-root>`，根据 `window.ln.lazyModules` 注册 `/ai` 的前端路由并加载 General AI。 |
| `GeneralAI.Shell` | 显示 `General AI`，读取 `lnaisidebar` 配置并加载 Sidebar Client。 |
| `Sidebar.Client` | 显示 `AI Sidebar`，请求同源的 `/f/sidebar/hello`，再显示响应文本。 |
| `Sidebar.Server` | 提供 `GET /f/sidebar/hello`，并生成 `/swagger/v1/swagger.json`。 |

## 架构图

```mermaid
flowchart TD
    Visit("浏览器打开 /ai") --> Page("Radix.Maximus · 7136<br/>返回 Razor HTML 和模块配置")
    Config("Maximus.Protege<br/>appsettings.json") -.->|"站点配置"| Page

    Page -->|"浏览器加载 App Shell JS"| Shell("Angular.AppShell<br/>挂到 app-root，匹配 /ai")
    Shell -->|"加载 General AI 模块"| GeneralAI("GeneralAI.Shell<br/>显示 General AI")
    GeneralAI -->|"挂载 Sidebar 模块"| Client("Sidebar.Client<br/>显示 AI Sidebar")

    Client -->|"同源 GET /f/sidebar/hello"| Proxy("Radix.Maximus · 7136<br/>同一个进程，负责 API 转发")
    Swagger("Sidebar.Server 的 Swagger<br/>/swagger/v1/swagger.json") -.->|"Maximus 启动时读取并注册 GET 路由"| Proxy
    Proxy -->|"转发 GET /f/sidebar/hello"| Server("Sidebar.Server · 5081<br/>返回 Hello World")

    classDef main fill:#e3f1fd,stroke:#b7cde2,color:#164e7d;
    classDef config fill:#f4f7fa,stroke:#c8d5e1,color:#34495d;
    class Visit,Page,Shell,GeneralAI,Client,Proxy,Server main;
    class Config,Swagger config;
```

`Hello World` 沿 API 链路返回到 Sidebar，再显示在页面上。虚线表示配置或 Swagger 在启动阶段的作用。

[查看或下载架构图 PNG](docs/architecture.png)

## Radix.Maximus 启动时怎么注册路由

| 路由 | 来源 | 访问时发生什么 |
| --- | --- | --- |
| 页面 `GET /ai` | `Spa.Pages.default.Route` | `MapControllerRoute(...)` 注册 MVC 页面路由，匹配后渲染 `SpaLayout.cshtml`。 |
| API `GET /f/sidebar/hello` | Sidebar Server 的 Swagger 中的 `paths` 和 `get` | `MapGetRoutesAsync(...)` 下载 Swagger 并注册转发路由。匹配后，Maximus 向 Sidebar Server 发出 GET 请求。 |

这两类服务端路由都在 `app.Run()` 前配置好。浏览器收到 `/ai` 的 HTML 后，Angular App Shell 再使用 `Spa.Modules.lngeneralai.RoutePath` 注册自己的 `ai` 路由。服务端的 `/ai` 决定返回哪份 HTML，浏览器里的 `ai` 决定挂载哪个模块。

[Maximus 启动代码](Radix.Maximus/Program.cs#L43) · [OpenAPI 路由注册](Radix.Maximus/Proxy/OpenApiProxyRoutes.cs#L7) · [本地配置](Maximus.Protege/appsettings.json)

## 本地启动

准备支持 .NET 10 的 Visual Studio、.NET 10 SDK 和 Node.js 24。在仓库根目录打开 PowerShell，构建三个前端：

```powershell
cd Angular.AppShell
npm ci
npm run build

cd ../GeneralAI.Shell
npm ci
npm run build

cd ../Sidebar.Client
npm ci
npm run build
```

生成的 JS 会放到 `Radix.Maximus/wwwroot` 下，由 Maximus 提供。本地只需要启动两个 .NET 项目。

1. 在一个 Visual Studio 窗口打开 `Sidebar.Server/Sidebar.Server.csproj`，选择 `Sidebar.Server` 启动配置，按 **F5**。服务监听 `http://localhost:5081`。
2. 在另一个窗口打开 `Radix.Maximus/Radix.Maximus.csproj`，选择 `https` 启动配置，按 **F5**。先让 Sidebar Server 启动完成，因为 Maximus 会在启动时读取它的 Swagger。
3. 打开 [本地 `/ai`](https://localhost:7136/ai)。页面应依次显示 **General AI**、**AI Sidebar** 和 **Hello World**。

## 验证 Swagger 注册和 API 转发

1. 打开 [Sidebar Server 的 Swagger JSON](http://localhost:5081/swagger/v1/swagger.json)。确认 `paths` 下有 `/f/sidebar/hello`，其中定义了 `get`。
2. 在 Maximus 的启动日志里找下面这行。它表示 Maximus 已从 Swagger 读取并注册 GET 路由。

   ```text
   Registered GET /f/sidebar/hello from http://localhost:5081/swagger/v1/swagger.json
   ```

3. 在 `/ai` 页面打开 **F12 → Network → Fetch/XHR**，刷新并选中 `hello`。确认请求是 `GET https://localhost:7136/f/sidebar/hello`，状态是 `200 OK`，**Response** 是 `Hello World`。

浏览器的 Network 会显示 `7136`，因为浏览器把请求发给 Maximus。Maximus 在服务端把请求转给 `5081`，再把响应送回浏览器。
