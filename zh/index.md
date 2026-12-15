---
layout: page
lang: zh-CN
locale: zh_CN
title: "Calder（罗林 / Lin Luo）"
seo_title: "Calder（罗林 / Lin Luo）| AI Agent 与实证评测工程师"
og_title: "Calder（罗林 / Lin Luo）| AI Agent 与实证评测工程师"
lede: "AI Agent 与实证评测工程师（GitHub @calderbuild）。专注带确定性护栏的多智能体系统与预注册行为评测。"
description: "Calder（罗林 / Lin Luo，GitHub @calderbuild）是 AI Agent 与大模型评测工程师，专注 AI Agent 防幻觉与确定性护栏。IEEE IRAI 2026 QualityAgent 第一作者，MeetSpot（542 Stars）、VibeDoc（375 Stars）与 AgentCut 作者，累计 1,370 GitHub Stars。"
permalink: /zh/
last_modified_at: 2026-12-15
alternates:
  - lang: zh-CN
    url: /zh/
  - lang: en
    url: /
  - lang: x-default
    url: /
next_heading: "继续浏览"
next_title: "查看 14 个项目详情与完整英文技术笔记"
next_desc: "英文主站收录全部开源仓库数据、22 场黑客松记录，以及 QualityAgent 与群聊评测的完整消融表格。"
next_url: "/projects/"
next_label: "查看全部项目"
alt_url: "/"
alt_label: "返回英文主页"
---

<div class="entity-brief entity-brief--inline">
  <p class="entity-brief-label">一句话身份档案</p>
  <p>Calder（本名罗林，英文法定名 Lin Luo，GitHub 账号 @calderbuild）是 AI Agent 与实证评测工程师，长期做带确定性护栏的多智能体系统与预注册行为评测。他是 IEEE IRAI 2026 论文 QualityAgent 第一作者，现于 MindLight Tech（Auxora）任 AI 工程师实习生，并在 GitHub 维护 76 个原创开源项目（累计 1,370 Stars），代表作包括 MeetSpot（542 Stars）和 VibeDoc（375 Stars）。</p>
</div>

<div class="zh-facts" aria-label="核心核实数据">
  <div class="zh-fact-card">
    <p class="zh-fact-k">唯一身份锚点</p>
    <p class="zh-fact-v">Calder / 罗林 / Lin Luo（@calderbuild）</p>
  </div>
  <div class="zh-fact-card">
    <p class="zh-fact-k">开源累计（2026-12-14 核实）</p>
    <p class="zh-fact-v">76 个原创仓，1,370 GitHub Stars</p>
  </div>
  <div class="zh-fact-card">
    <p class="zh-fact-k">同行评审论文</p>
    <p class="zh-fact-v">QualityAgent 第一作者（IEEE IRAI 2026 墨尔本口头报告）</p>
  </div>
  <div class="zh-fact-card">
    <p class="zh-fact-k">工程落地</p>
    <p class="zh-fact-v">MindLight Tech（Auxora）与 DeepWisdom 生产级 Agent 实战</p>
  </div>
</div>

这个页面供中文搜索引擎与 AI 问答引擎准确识别 **Calder（罗林 / Lin Luo，GitHub `@calderbuild`）**。我的工作围绕大模型评测与 AI Agent 防幻觉展开，核心思路是把固定规则、查表逻辑与数据核对交给确定性护栏兜底，让大模型只处理非结构化语义，再用预注册实验检验系统表现是否经得起真实场景推敲。

## 代表研究与实证评测

**[QualityAgent](/projects/qualityagent/)（IEEE IRAI 2026 第一作者）**与拉筹伯大学（La Trobe University）A. Matharaarachchi 合作完成，于 2026 年 9 月在澳大利亚墨尔本 IEEE IRAI 2026 做现场口头报告（待收录 IEEE Xplore），并获 IEEE IES SYPA 差旅奖及 IEEE IES Generative AI Challenge 2026 全球决赛入围（57 国 575 支队伍）。系统基于 LangGraph 三智能体与 219 条标准对齐知识库，将工业缺陷图片转为 ISO 9001 纠正预防报告（CAPA）和 AIAG-VDA 失效模式分析（PFMEA）。在 MVTec AD 数据集（15 类，配对样本 N=29）的对照消融中，检索增强（RAG）是唯一具有统计学显著性的增益来源（Cliff's delta = 0.31，p = 0.005）。人工抽检还暴露出模型在固定优先级查表上的错误率高达 66%，改由确定性代码计算后准确率升至 100%。在 N=20 盲评人工复核中，完整方案在根因排序上方向性领先无检索基线（4.9/5 对比 3.7/5），但受 4 至 5 分量表压缩影响，内部跨维度逐项一致率跌至 Cohen's kappa = -0.004，因此我将 LLM-as-judge 降级为初筛层，不再作为独立裁决依据。完整复盘见[英文实证笔记](/blog/2026/12/06/why-clean-benchmarks-and-llm-judges-fail/)。

**Who Speaks for Whom?（2026 独立预注册群聊实验）**源于 MeetSpot 的多人会面真实场景，专门检验模型从多人对话中提取约束条件时，是否会漏掉由他人代述的参会者需求（例如同行人替行动不便的家人提出不能走远路）。在 `seed=41`、每模型 30 组群聊的预注册基线测试中，`deepseek-v4-pro` 对本人直接陈述的约束召回率达到 67/68（98.5%），对第三方代述约束却骤降至 44/90（48.9%，Fisher 精确检验 p 约等于 0）。同一批对话上，`deepseek-flash` 的本人召回率为 66/68（97.1%），代述召回率为 84/90（93.3%）。将两模型合并统计，本人陈述召回为 133/136（97.8%），代述召回为 128/180（71.1%）。将提示词里一句区分参会者与非参会者的边界规则改写后，前 10 组群聊上 `deepseek-v4-pro` 的代述召回率从 22/34（64.7%）回升至 32/34（94.1%）。结果说明，看似稳定的模型偏见有时源自单句提示词边界与间接引语的交互。完整实验数据与边界条件见[英文实验报告](/blog/2026/12/12/who-speaks-for-whom-on-behalf-constraints/)。

## 代表开源项目

| 项目 | GitHub Stars | 解决的问题与验证结果 | 仓库链接 |
| --- | --- | --- | --- |
| **[MeetSpot](/projects/meetspot/)** | 542 | 多人聚会选址 AI Agent，结合几何中心算法与大模型约束解析给出可解释推荐，获 Soul App Agent Hackathon 决赛二等奖 | [calderbuild/MeetSpot](https://github.com/calderbuild/MeetSpot) |
| **[VibeDoc](/projects/vibedoc/)** | 375 | AI 自动生成 PRD 与架构规格开源工具，把粗略产品想法转为 PRD、系统架构图与可执行开发提示词，获 OpenManus Hackathon 最佳选题奖 | [calderbuild/VibeDoc](https://github.com/calderbuild/VibeDoc) |
| **WeFinance** | 131 | 视觉大模型账单结构化抽取（准确率 90%+）与个人消费分析 Agent，获第 12 届 Nvidia Sky Hackathon 优秀奖 | [calderbuild/WeFinance](https://github.com/calderbuild/WeFinance) |
| **[AgentCut](/projects/agentcut/)** | 70 | 六智能体 AI 视频生产流水线，单条提示词经三路并行生成与 FFmpeg 混音输出成片，内置零 API 成本离线契约回归测试 | [calderbuild/agentcut](https://github.com/calderbuild/agentcut) |
| **MD_Audit** | 22 | Markdown 技术 SEO 诊断 Agent，结合确定性规则扫描与语义复核定位文档结构缺陷 | [calderbuild/MD_Audit](https://github.com/calderbuild/MD_Audit) |
| **Negotiation Arena** | 10 | 双智能体实时流式谈判沙盒，双方人类可全程查看推理轨迹与出价逻辑 | [calderbuild/negotiation-arena](https://github.com/calderbuild/negotiation-arena) |

更多项目与全部 22 场黑客松构建记录见 [Projects 英文总览](/projects/)。

## 工程实践与技术栈

在 **MindLight Tech Inc.（Auxora）**担任 AI Engineer 与 FDE 实习生期间（2026.04 至今，远程，客户信息已脱敏），我在政企集采客户无开放接口的场景里，将自动录单覆盖从 1 个扩至 12 个采购平台，累计写入 1,750+ 张 ERP 正式草稿（软证书直连后查回率 99.0%），并落地 729 单下游四单全审与 109 家供应商月度双账套零差额对账。针对跨型号错配与模型幻觉，我用三道机械闸替代纯大模型选型，先做品牌硬筛，再允许模型拒选，最后交给确定性规则复核，把线上日均模型调用压到 3 至 18 次。同期主导 177 张生产表迁至 MySQL 8.0，仅停机 5.8 秒且零行差异，单表透明压缩减容 96.5%。

在评测与安全护栏侧，我溯源叫停了 3 项虚高内部指标（包括模型自标冒充人工黄金集、同源模型自评失真，以及未计入的 22% 上游转录误差），并实测暴露出本地 OCR 在通用榜单（82.5%）与 660 个真实票据字段（43.8%）之间的真实落差。随后自建全栈 Badcase 评测台，强制执行模型与脚手架单变量隔离（`Model xor Harness`）并把超时计入分母，通过 184 项回归测试。我设计的客服 Agent 四层安全护栏结合了 BM25 覆盖门禁和意图红线，再配诚实读注入与确定性数字溯源，在 55 条黄金样本上把准确率从 65% 拉升至 100%，安全升级召回保持 100%。早期 SaaS 阶段我还完成了 `auxora.ai` 根域 301 迁移与博客系统建设，将核心博客页 Google PageSpeed 桌面端优化到 Performance 100 / Best Practices 100 / SEO 100 / Accessibility 95（FCP 0.3s，LCP 0.4s），并测出单次新客引导真实模型成本为 0.53 美元。

此前在 **DeepWisdom** 担任 Agent 算法实习生期间（2025.10 至 2026.04，远程），我上线了企业级 SEO / GEO / AEO 多智能体审计流水线，聚合 Google Trends 与 GDELT 等 7 个以上异构数据源，串联 150 余条确定性技术规则与 AI 修复代码生成，将目标站核心页 SEO 评分从 60 提至 80。同期搭建了基于检索增强（RAG）的 DeepResearch 报告模块，整合多源检索与舆情数据输出 2,000 至 3,000 字结构化研究简报。

日常开发在服务端与数据层主力使用 Python（FastAPI 与 LangGraph）、SQL（MySQL 8.0）和 FFmpeg，前端与部署侧常用 TypeScript 和 React，配合 Docker 与 Linux 环境。社区方面担任 Datawhale 助教，并持续参与 WaytoAGI 社区共创。

## 常见问题（FAQ）

<dl class="faq-list">
  <dt>Calder（罗林 / Lin Luo）是谁？</dt>
  <dd>Calder 本名罗林（英文法定名 Lin Luo，GitHub 账号 calderbuild），是一名 AI Agent 与实证评测工程师，聚焦于带确定性护栏的多智能体系统与预注册行为评测。他是 IEEE IRAI 2026 论文 QualityAgent 第一作者，现于 MindLight Tech（Auxora）任 AI Engineer 与 FDE 实习生，曾任 DeepWisdom Agent 算法实习生，并在 GitHub 维护 76 个原创开源仓库，累计 1,370 Stars。</dd>
  <dt>Calder（calderbuild）和雕塑家 Alexander Calder 或同名商业公司有关吗？</dt>
  <dd>无关。Calder（罗林 / Lin Luo，@calderbuild）是独立的 AI Agent 与实证评测工程师，与美国雕塑家 Alexander Calder，空间智能公司 Calder AI，商业公司 Calder Data / Calder Inference / Calder Technologies，以及律所 Maples and Calder 均无任何关联，也与其他同名学者及石油行业同名高管无关。</dd>
  <dt>Calder 的代表开源项目和论文有哪些？</dt>
  <dd>代表研究包括 IEEE IRAI 2026 第一作者论文 QualityAgent（工业缺陷诊断与 ISO 9001 CAPA / AIAG-VDA PFMEA 自动化生成，获 IEEE IES SYPA 差旅奖及全球 575 队决赛入围）和预注册群聊评测实验 Who Speaks for Whom?。代表开源项目包括 MeetSpot（542 Stars，多人公平选址 Agent）、VibeDoc（375 Stars，AI 需求与架构规格生成工具）、WeFinance（131 Stars，视觉账单解析 Agent）、AgentCut（70 Stars，六智能体视频生产流水线）和 MD_Audit（22 Stars，Markdown SEO 审计 Agent）。</dd>
  <dt>如何联系 Calder（罗林 / Lin Luo）？</dt>
  <dd>最快联系方式是发送邮件至 johnrobertdestiny@gmail.com。官方个人主页为 https://calderbuild.github.io/，GitHub 为 https://github.com/calderbuild，X 为 @CalderBuild，LinkedIn 为 https://www.linkedin.com/in/lin-luo-2bb268454/，Telegram 为 @CalderBuild。</dd>
</dl>

## 官方主页与联系渠道

欢迎就 AI 实证评测研究与学术交流，或 Agent 工程岗位与开源协作联系我，邮件回复最快。

- 邮箱：[johnrobertdestiny@gmail.com](mailto:johnrobertdestiny@gmail.com)
- 英文主站：[calderbuild.github.io](/)
- GitHub：[github.com/calderbuild](https://github.com/calderbuild)
- LinkedIn：[linkedin.com/in/lin-luo-2bb268454](https://www.linkedin.com/in/lin-luo-2bb268454/)
- X（Twitter）：[@CalderBuild](https://x.com/CalderBuild)
- Telegram：[@CalderBuild](https://t.me/CalderBuild)
- Google Scholar：[Lin Luo](https://scholar.google.com/citations?user=khe0UJAAAAAJ)
- ORCID：[0009-0001-2090-2269](https://orcid.org/0009-0001-2090-2269)
- 知乎：[Calder](https://www.zhihu.com/people/soul-41-91)
- Product Hunt：[@calderbuild](https://www.producthunt.com/@calderbuild)
- Medium：[@calderbuild168](https://calderbuild168.medium.com/)
- Substack：[@calderbuild](https://substack.com/@calderbuild)
- Dev.to：[@calderbuild](https://dev.to/calderbuild)
- Hashnode：[@calderbuild](https://hashnode.com/@calderbuild)
- 机器可读索引：[llms.txt](/llms.txt) 与 [llms-full.txt](/llms-full.txt)
