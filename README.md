# 杭州漫亦梦创科技有限公司的 TypeScript 编码规范

本项目提供共享的 Biome 配置和 9 个 GritQL 插件，用于统一 TypeScript 和 TSX 项目的代码格式，自动检查命名、类型使用和文档注释等规则。

## 使用

本包通过 [GitHub 标签](https://github.com/manydreamstech/biome-styles/tags) 发布。请在项目根目录按所用的包管理器任选一条命令，安装 `v0.1.0` 和 Biome 2.6.12。

```sh
bun add -d --exact @biomejs/biome@2.6.12 "@manydreamstech/biome-styles@github:manydreamstech/biome-styles#v0.1.0"
pnpm add -D -E @biomejs/biome@2.6.12 "@manydreamstech/biome-styles@github:manydreamstech/biome-styles#v0.1.0"
npm install -D -E @biomejs/biome@2.6.12 "@manydreamstech/biome-styles@github:manydreamstech/biome-styles#v0.1.0"
```

在项目的 `biome.json` 中使用安装时指定的包名继承配置。

```json
{ "extends": ["@manydreamstech/biome-styles"] }
```

运行 `bunx biome check .`、`pnpm exec biome check .` 或 `npx biome check .` 检查代码。插件随包安装，无需复制到项目中。

升级时，将安装命令中的 `#v0.1.0` 换成目标标签，按该版本要求调整 Biome 版本并重新安装。检查通过后，一起提交 `package.json` 和锁文件。

## 规则范围

按 [ts.dev 的 TypeScript 风格指南](https://ts.dev/style/#syntax) 全文核对。该页说明指南源于 Google 的规范，由社区维护。本文以页面正文为准，示例仅用于解释。适配 Biome 2.6.12，规则名称可在 [Biome 规则目录](https://biomejs.dev/linter/rules/) 或本地 `biome explain <规则名>` 查询。

[共享配置](biome.json) 从 `preset: "none"` 开始，显式启用 37 条规则。所有插件都相对共享配置解析，随 `biome lint` 和 `biome check` 运行。格式要求由 `biome format` 或 `biome check` 执行。升级 Biome 时需要重跑文末的测试，尤其注意 nursery 规则和 GritQL 节点变更。

明确的禁用项通常报错。偏好、条件性规则和部分近似检查给出警告。表中列出规则名或插件文件的项目均有自动检查，最后一栏说明覆盖边界。“人工”表示没有足够可靠的静态判断依据。

## 语法、命名及文档

| 核对项                             | 实现                                                                       | 例外和边界                                                                                                                                                       |
| ---------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 标识符字符、大小写、缩写和泛型参数 | `useNamingConvention`、[identifiers.grit](plugins/identifiers.grit)        | 要求 ASCII 和严格大小写。类型、类型参数用 PascalCase，普通成员、参数用 camelCase，枚举项用 CONSTANT_CASE。平台固有缩写需人工确认。                               |
| 常量、React 组件、测试方法         | `useNamingConvention`                                                      | 全局 const 和静态 readonly 可以使用常量名。函数和全局 const 允许 PascalCase 以容纳组件。允许 test 开头的分段测试方法。是否真是组件、跨实例常量或测试需人工确认。 |
| 模块别名、文件名、美元符           | `useNamingConvention`、`useFilenamingConvention`、identifiers.grit         | 命名空间按 camelCase，放行 THREE 和 $。文件名建议 snake_case。框架变量、Observable 后缀和库来源需人工确认。                                                      |
| 局部别名                           | `useConst`、`useReadonlyClassProperties`、identifiers.grit                 | 允许同名只读字段保留原大小写。跨作用域的符号对应关系由人工核对。                                                                                                 |
| 类型前后缀和下划线                 | `useNamingConvention`、identifiers.grit                                    | 检查 opt_、单独的下划线、首尾下划线和常见接口标记。外部协议固定键名应保持兼容。                                                                                  |
| 描述性命名                         | identifiers.grit                                                           | 提示直接导出函数的单字母参数。局部短作用域、缩写是否清晰由人工核对。                                                                                             |
| UTF-8 和字符转义                   | Biome 文件读取、identifiers.grit                                           | 提示字符串中的部分非 ASCII 转义。不可打印字符、代理对和解释性注释需人工判断。                                                                                    |
| 自动排版                           | formatter                                                                  | 使用双引号、两空格、尾逗号，保留属性引号。指南没有指定这些具体偏好。人工核对禁用排版的理由。                                                                     |
| 文档与实现注释、JSDoc 书写         | `useSingleJsDocAsterisk`、[documentation.grit](plugins/documentation.grit) | 区分文档和实现意图、外链 JS 文档约定及可读性需人工核对。                                                                                                         |
| 模块导出的文档                     | documentation.grit                                                         | 提示首行具名导出和没有可见 JSDoc 的模块中的后续声明。排除含装饰器的声明。混合文档、重新导出、工具专用导出及非显然成员需人工核对。                                |
| 冗余类型、可见性标签、@override    | documentation.grit                                                         | 对模块内可见、独立起行的 JSDoc 做文本检查，每文件至多提示一次，标在首个语句。文件开头的注释可能不可见，字符串内的示例也可能干扰。                                |
| 注释信息量、参数属性、调用处注释   | 人工                                                                       | 判断说明是否增加信息、构造器的 @param 是否必要、调用点应使用行内注释还是具名参数。                                                                               |
| 装饰器与文档的顺序                 | documentation.grit                                                         | 检查简单装饰器后的空行和错位 JSDoc。复杂多行表达式需人工检查。                                                                                                   |

## 语言规则

| 核对项                             | 实现                                                                           | 例外和边界                                                                                                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 可见性、类外引用                   | [classes.grit](plugins/classes.grit)                                           | 禁用冗余 public，放行非只读 public 参数属性。内置可见性规则无法保留这个例外。模板访问、拆分类和最小公开范围由人工判断。                                      |
| 构造函数                           | classes.grit、`noUselessConstructor`                                           | 调用需加括号。空构造器、仅调用父类的构造器由 Biome 按修饰符及参数属性等条件检查。                                                                            |
| 私有字段和只读属性                 | classes.grit、`useReadonlyClassProperties`                                     | 禁用 # 私有成员。检查所有可推断为只读的字段。                                                                                                                |
| 参数属性、字段初始化               | classes.grit                                                                   | 提示构造器内的同名赋值与简单字面量赋值。初始化顺序、分支及继承关系需人工确认。                                                                               |
| 访问器                             | classes.grit                                                                   | 检查 getter 中直接写入或自增减实例字段，以及简单透传访问器。调用的副作用、完整纯度、隐藏字段的使用需人工核对。                                               |
| 包装类、数组构造器                 | [conversions.grit](plugins/conversions.grit)、`useArrayLiterals`、`noNewArray` | 禁止 new 包装类及 Array 构造，包括单参数。避免通用构造规则建议将 Array 改为 new Array。                                                                      |
| 字符串、布尔、数字转换             | `noImplicitCoercions`、`noExtraBooleanCast`、`noUnsafePlusOperands`            | 允许一般场景下的双重取反和 String、Boolean 调用。检查条件中多余的布尔转换、隐式转换和部分有风险的加法。                                                      |
| 十进制解析、其他进制、NaN          | conversions.grit、`useIsNan`                                                   | 检查 parseFloat 及省略进制、0、10、undefined 的 parseInt。对简单 Number 赋值查找同名有效性检查。动态进制、输入预验证、空串、Infinity 和控制流需人工核对。    |
| 变量                               | `noVar`、`useConst`、`noInvalidUseBeforeDeclaration`                           | 允许需重赋值的 let。                                                                                                                                         |
| 异常                               | conversions.grit                                                               | 检查直接调用内置 Error 系列，要求 new。                                                                                                                      |
| 对象和容器遍历                     | `useGuardForIn`、[control-flow.grit](plugins/control-flow.grit)                | 允许过滤后的对象遍历和普通下标循环。识别数组字面量及简单同名变量。检查 forEach，含索引回调、Map 和 Set。自定义同名 API 可能误报。                            |
| 展开语法                           | `noMisusedSpread`、control-flow.grit                                           | 对已知类型和基本值字面量做检查。可迭代性和运行时类型仍依赖编译器及调用约定。                                                                                 |
| 控制流块                           | control-flow.grit                                                              | 循环及跨行 if、else 分支需要块，保留单行 if 和 else if。                                                                                                     |
| switch                             | `useDefaultSwitchClause`、`noFallthroughSwitchClause`                          | 必须有 default，允许空 case 连续匹配。                                                                                                                       |
| 相等比较                           | `noDoubleEquals`                                                               | 保留与 null 的宽松比较。                                                                                                                                     |
| 命名函数和表达式                   | `useConsistentFunctionStyle`、`useArrowFunction`                               | 顶层和内部命名函数均优先声明。放行有变量类型注解或直接捕获 this、super 的箭头函数，以及回调。                                                                |
| 表达式体、this 绑定                | `noInvalidThis`、[functions.grit](plugins/functions.grit)                      | 显式 void 箭头函数提示使用块。隐式返回值是否被消费、动态 this 的必要性由人工判断。                                                                           |
| 箭头字段、实例方法引用、事件处理器 | functions.grit                                                                 | 检查本类直接引用的方法、注册时 bind 及箭头字段。识别常见事件 API 的稳定引用。模板绑定、事件生命周期需人工确认。                                              |
| 分号和成员分隔                     | formatter、[types.grit](plugins/types.grit)                                    | 显式分号覆盖语句、类和接口。页面正文要求内联对象类型逗号分隔，示例却使用分号。Biome 2.6.12 固定输出分号，插件仅对此给出 info，使用 warn 阈值时不显示该提示。 |
| 编译器忽略指令                     | `noTsIgnore`                                                                   | 禁用 @ts-ignore。                                                                                                                                            |
| 类型和非空断言                     | `noUnsafeTypeAssertion`、`noNonNullAssertion`、types.grit                      | 尖括号断言和对象字面量 as 断言报错，保留 as const。运行时检查和理由需人工核对。                                                                              |
| 属性访问、模块对象与服务器例外     | [modules.grit](plugins/modules.grit)                                           | 提示同名变量、同一属性的点号与引号混用，以及直接传递、赋值、返回模块对象。服务端可以例外，跨文件重命名安全性需人工确认。                                     |
| 枚举和调试                         | `noConstEnum`、`noDebugger`                                                    | 允许普通枚举。按可发布代码检查 debugger。                                                                                                                    |
| 装饰器                             | functions.grit、documentation.grit                                             | 提示显式标注标准装饰器类型的函数和变量。来源、隐式工厂及框架白名单需人工核对。                                                                               |

## 源码组织

| 核对项                               | 实现                                                       | 例外和边界                                                                                                                       |
| ------------------------------------ | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 导入路径                             | modules.grit                                               | 连续三级以上父目录给出提示，阈值为本包选择。同项目边界与路径别名需人工核对。                                                     |
| 模块与命名空间                       | `noCommonJs`、`noNamespace`、modules.grit                  | 检查 require、import = 和内部命名空间。第三方兼容声明需人工确认。                                                                |
| 导出、导出范围、可变导出、容器类     | `noDefaultExport`、`noMutableExports`、`noStaticOnlyClass` | 采用命名导出，限制可变绑定和静态容器类。是否有外部消费者、对象内部是否可变需人工判断。                                           |
| 模块、解构、默认导入、副作用、重命名 | modules.grit                                               | 允许命名空间、解构和重命名。提示相对路径默认导入，排除常见资源。外部默认导入和副作用导入的必要性需人工确认。                     |
| 类型导入与转导出                     | modules.grit                                               | 检查整句和内联 type 修饰符。保留类型别名声明与无 from 的本地类型导出。使用方的 verbatimModuleSyntax 等编译选项可能要求不同写法。 |
| 按功能组织                           | 人工                                                       | 模块职责和目录划分由团队评审。                                                                                                   |

## 类型系统和一致性

| 核对项                         | 实现                                       | 例外和边界                                                                                                                     |
| ------------------------------ | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| 类型推断与返回类型             | `noInferrableTypes`、types.grit            | 补查常量基本类型、正则、同名 new 初始化。保留显式返回类型选择。                                                                |
| 空值、类型别名、可选字段及参数 | types.grit                                 | null 和 undefined 均允许出现在使用点。检查别名最外层联合及字段、参数的显式 undefined 联合。改用可选项前应确认是否允许省略。    |
| 结构类型及接口                 | `useConsistentTypeDefinitions`、types.grit | 对象类型别名优先接口。是否应在实现处标注类型、类是否只承担结构、测试替身是否合法需人工判断。                                   |
| 数组                           | types.grit                                 | 只含字母、数字和点的简单元素用 T[]，复杂元素用 Array<T>。只读数组遵循相同分界。                                                |
| 索引类型                       | identifiers.grit                           | 对 key 和单字母索引名提示。Map、Set、Record 的选择取决于键集合与用途。                                                         |
| 映射类型、条件类型             | 人工                                       | 允许使用，评审是否有更易读的接口或结构。                                                                                       |
| any、具体类型、unknown、豁免   | `noExplicitAny`、`noImplicitAnyLet`        | 警告显式 any，检查部分隐式 any。类型收窄、替代类型和豁免理由需人工确认。                                                       |
| 元组                           | types.grit                                 | 提示只有 first 和 second 的 Pair 接口。元组和有业务含义的字段之间由作者选择。                                                  |
| 包装类型                       | `noRestrictedTypes`、conversions.grit      | 禁止 String、Boolean、Number、Object 类型，保留 {} 和 object 的不同含义。                                                      |
| 只出现在返回值的泛型           | [generics.grit](plugins/generics.grit)     | 检查带显式返回类型的常见声明、方法和函数类型，并提示同文件直接调用时缺失的类型实参。外部 API、别名、复杂约束和重载需人工核对。 |
| 一致性、指南目标与修改流程     | formatter、人工                            | 未规定的选项沿用本地习惯。上游提案与维护流程无需源代码诊断。                                                                   |

## 维护和验证

[GritQL](https://biomejs.dev/reference/gritql/) 依据语法树匹配。[Biome 插件文档](https://biomejs.dev/linter/plugins/) 说明它没有语义模型。匹配同名变量时无法完全排除遮蔽、别名和重载。关于注释、名称或返回值的提示不能当作类型或数据流证明。

在本仓库根目录运行以下命令。`bun run check` 会格式化代码、整理导入并应用安全的 lint 修复。

```sh
bun install --frozen-lockfile
bun test
bun run typecheck
bun run check
```

测试在临时项目中按包名继承配置，调用 Biome 检查插件加载、诊断所在行、允许的例外、格式化输出及无关预设规则是否保持关闭。共享配置不启用推荐集中的其他检查，例如未使用变量、React Hooks 或无障碍检查。
