# RC AI Tier2 Hello World

这个本地 Demo 演示 RC AI Tier 2 的微前端加载和 API 转发。打开 `/ai` 后，App Shell 的通用宿主通过 Webpack Module Federation 加载 `./RcModule`，再通过 `version-1` 接口挂载 General AI。General AI 加载 Sidebar 的 `./RcComponent`，Sidebar 通过 Maximus 请求后端并显示 `Hello World`。两个联邦入口名都来自 Maximus 配置。

## 六个项目

| 项目 | 作用 |
| --- | --- |
| `Maximus.Protege` | 配置页面、前端模块的 `RemoteEntry` 和 `ExposedModule`，以及 Sidebar Server 的 Swagger 地址。 |
| `Radix.Maximus` | ASP.NET Core MVC 宿主。返回带 `<app-root>` 的 Razor HTML、提供前端 JS，并转发 API。 |
| `Angular.AppShell` | 使用 Angular 21。匹配 `/ai` 后，由通用宿主加载 `./RcModule` 并通过 `version-1` 接口挂载 General AI。 |
| `GeneralAI.Shell` | 使用 Angular 20.3，创建应用时通过 `provideZonelessChangeDetection()` 显式启用 Zoneless。暴露 V1 挂载入口 `./RcModule`，再通过模块联邦加载并挂载 Sidebar。 |
| `Sidebar.Client` | 使用 Angular 21，通过 `./RcComponent` 导出 `mountZonelessCustomElementAsync()`。挂载后请求同源的 `/f/sidebar/hello` 并显示响应。 |
| `Sidebar.Server` | 提供 `GET /f/sidebar/hello`，并生成 `/swagger/v1/swagger.json`。 |

## 架构图

```mermaid
---
config:
  flowchart:
    wrappingWidth: 360
---
flowchart TD
    Visit("浏览器打开 /ai") --> Page("Radix.Maximus · 7136<br/>返回 Razor HTML<br/>和 window.ln.lazyModules")
    Config("Maximus.Protege<br/>appsettings.json<br/>配置两个 ExposedModule") -.->|"站点配置"| Page

    Page -->|"浏览器加载 App Shell JS"| Shell("Angular.AppShell · Angular 21<br/>挂到 app-root，匹配 /ai")
    Shell --> Host("通用微前端宿主")
    Host -->|"Webpack 模块联邦<br/>加载 ./RcModule<br/>调用 version-1 挂载接口"| GeneralAI("GeneralAI.Shell · Angular 20.3<br/>显式启用 Zoneless<br/>注册并返回 ln-generalai")
    GeneralAI -->|"Webpack 模块联邦<br/>/sidebar/remoteEntry.js<br/>get('./RcComponent')<br/>mountZonelessCustomElementAsync()"| Client("Sidebar.Client · Angular 21<br/>注册 ln-aisidebar，显示 AI Sidebar")

    Client -->|"同源 GET /f/sidebar/hello"| Proxy("Radix.Maximus · 7136<br/>同一个进程，负责 API 转发")
    Swagger("Sidebar.Server 的 Swagger<br/>/swagger/v1/swagger.json") -.->|"启动时读取 Swagger<br/>注册 GET 路由"| Proxy
    Proxy -->|"转发 GET /f/sidebar/hello"| Server("Sidebar.Server · 5081<br/>返回 Hello World")

    classDef main fill:#e3f1fd,stroke:#b7cde2,color:#164e7d;
    classDef config fill:#f4f7fa,stroke:#c8d5e1,color:#34495d;
    class Visit,Page,Shell,Host,GeneralAI,Client,Proxy,Server main;
    class Config,Swagger config;
```

两次 `get(...)` 使用的模块名由 Maximus 写入 `window.ln.lazyModules` 的 `exposedModule` 字段。`Hello World` 沿 API 链路返回到 Sidebar，再显示在页面上。

[查看或下载架构图 PNG](docs/architecture.png)

## Radix.Maximus 启动时怎么注册路由

| 路由 | 来源 | 访问时发生什么 |
| --- | --- | --- |
| 页面 `GET /ai` | `Spa.Pages.default.Route` | `MapControllerRoute(...)` 注册 MVC 页面路由，匹配后渲染 `SpaLayout.cshtml`。 |
| API `GET /f/sidebar/hello` | Sidebar Server 的 Swagger 中的 `paths` 和 `get` | `MapGetRoutesAsync(...)` 下载 Swagger 并注册转发路由。匹配后，Maximus 向 Sidebar Server 发出 GET 请求。 |

这两类服务端路由都在 `app.Run()` 前配置好。渲染 `/ai` 时，Maximus 把 `RemoteEntry` 和 `ExposedModule` 写入 `window.ln.lazyModules`，字段名分别是 `remoteEntry` 和 `exposedModule`。

App Shell 匹配 `ai` 路由后，把 `lngeneralai` 的配置交给通用宿主。宿主调用 `container.get(exposedModule)` 取得 `./RcModule`，再调用它导出的 `version-1` 方法 `mountCustomElementAsync()`。General AI 注册自定义元素并返回 `customElementName: "ln-generalai"`，宿主用这个名字把元素插入页面。

[通用宿主](Angular.AppShell/src/generic-micro-frontend-host.component.ts#L44) · [General AI 的 V1 挂载入口](GeneralAI.Shell/src/main.ts#L18)

General AI 的 Sidebar 宿主读取 `lnaisidebar` 配置，从 `/sidebar/remoteEntry.js` 取得 `./RcComponent`，再调用 `mountZonelessCustomElementAsync()`。Sidebar 注册自定义元素并返回挂载结果，宿主收到成功结果后显示 `<ln-aisidebar>`。

[General AI 的 Sidebar 宿主](GeneralAI.Shell/src/sidebar-host.component.ts#L47) · [Sidebar 的 Zoneless 挂载入口](Sidebar.Client/src/main.ts#L42)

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

在三个前端目录分别运行 `npm ls @angular/core`，可以确认 App Shell 和 Sidebar 安装的是 Angular 21，General AI 安装的是 Angular 20.3。

1. 在一个 Visual Studio 窗口打开 `Sidebar.Server/Sidebar.Server.csproj`，选择 `Sidebar.Server` 启动配置，按 **F5**。服务监听 `http://localhost:5081`。
2. 在另一个窗口打开 `Radix.Maximus/Radix.Maximus.csproj`，选择 `https` 启动配置，按 **F5**。先让 Sidebar Server 启动完成，因为 Maximus 会在启动时读取它的 Swagger。
3. 打开 [本地 `/ai`](https://localhost:7136/ai)。页面应依次显示 **General AI**、**AI Sidebar** 和 **Hello World**。

在 **F12 → Network** 勾选 **Disable cache** 后刷新。确认 `/general-ai/remoteEntry.js` 和 `/sidebar/remoteEntry.js` 都返回 `200`。两个请求都显示为 `remoteEntry.js` 时，点开 **Headers → Request URL** 查看完整路径。在 **Console** 输入 `window.ln.lazyModules`，确认 `lngeneralai` 和 `lnaisidebar` 的 `exposedModule` 分别是 `./RcModule` 和 `./RcComponent`。

在 **Elements** 搜索 `<app-generic-micro-frontend-host>`，确认它里面有 `<ln-generalai>`，再确认 `<app-sidebar-host>` 里出现 `<ln-aisidebar>`。这两个元素分别由 General AI 的 V1 挂载和 Sidebar 的 Zoneless 挂载流程生成。

## 验证 Swagger 注册和 API 转发

1. 打开 [Sidebar Server 的 Swagger JSON](http://localhost:5081/swagger/v1/swagger.json)。确认 `paths` 下有 `/f/sidebar/hello`，其中定义了 `get`。
2. 在 Maximus 的启动日志里找下面这行。它表示 Maximus 已从 Swagger 读取并注册 GET 路由。

   ```text
   Registered GET /f/sidebar/hello from http://localhost:5081/swagger/v1/swagger.json
   ```

3. 在 `/ai` 页面打开 **F12 → Network → Fetch/XHR**，刷新并选中 `hello`。确认请求是 `GET https://localhost:7136/f/sidebar/hello`，状态是 `200 OK`，**Response** 是 `Hello World`。

浏览器的 Network 会显示 `7136`，因为浏览器把请求发给 Maximus。Maximus 在服务端把请求转给 `5081`，再把响应送回浏览器。
