# Security Policy / 安全策略

## Reporting a Vulnerability / 报告安全漏洞

Please **do NOT** report security vulnerabilities, exposed credentials, or exploit details through public GitHub Issues, Discussions, or Pull Requests.

请**不要**通过公开的 GitHub Issue、Discussion 或 Pull Request 披露安全漏洞、凭据泄露或攻击利用细节。

Instead, please use GitHub's **Private Vulnerability Reporting** channel on this repository:
- Go to the **Security** tab -> **Advisories** -> **Report a vulnerability**
- Direct link: `https://github.com/calderbuild/calderbuild.github.io/security/advisories/new`

请通过本仓库的 GitHub **Private Vulnerability Reporting（私有漏洞报告）** 提交：
- 入口：仓库顶部 **Security** 标签 -> **Advisories** -> **Report a vulnerability**

### What to Include / 报告内容建议
- Affected file path, commit SHA, or version / 受影响的文件路径、提交哈希或版本
- Minimal reproduction steps or proof-of-concept / 最小复现步骤或验证方式
- Potential impact and suggested mitigation (if any) / 潜在影响与修复建议（如有）

## Response & Disclosure Timeline / 响应与披露周期

- **Initial acknowledgment / 首次确认**：Within 3 business days (72 hours) / 3 个工作日（72 小时）内确认收到。
- **Triage & remediation / 评估与修复**：Critical issues (exposed secrets, remote code execution, auth bypass) are prioritized immediately; non-critical issues are addressed on a best-effort open-source basis.
- **Coordinated disclosure / 协同披露**：Please allow up to 90 days for remediation before public disclosure, unless an earlier fix is published.

## Scope / 适用范围

- **In scope**：Code, configuration, and GitHub Actions workflows maintained in this repository.
- **Out of scope**：Third-party LLM model behavior/hallucinations, user-supplied API keys or self-hosted infrastructure misconfigurations, and upstream third-party dependencies (please report upstream and open a dependency update PR if needed).
