# 史途 B2-05 / Dot 完整源码交接

本目录包含已交付 B2-05 完整开发工程，七个二进制分片（各不超过 4.5 MiB）及自动还原程序。原工程 30882917 字节，SHA-256 `cce84d6af3590f28466c7935f0c5876e73a7b961742ad0d7f2e28f3df2c70a66`。这不是重新开发，也不是生产部署。

## Codex 获取方法

在**新建空目录**运行：

```bash
curl -fL https://raw.githubusercontent.com/huangyu090427-alt/edgetunnel/shitu-b2-05-dot/B205/restore.py -o restore.py
python3 restore.py shitu-b2-05-dot
cd Shitu-B2-05
```

程序逐片校验 SHA-256、拼包校验、ZIP CRC 校验并安全解压。只需下载此目录的 restore.py，不需要克隆大型 edgetunnel 仓库。可将上述分支名改为本次固定提交 SHA。

先读 START-B205.md、B205-REPORT.md、B205-CONTRACT.md、部署配置-B205.md。Codex 最新本地 b2fa842 与 Dot 源码都从 04A 独立开发，必须核对公共文件并合并，不能直接覆盖另一方最新修改。保留已有实际机制、原始立绘、存档兼容、真实班级数据隔离；此轮以 Beta2 上线收尾为主，不新增非必要功能或重新绘图。注意此交接只有开发源码及测试资料，不含真实账号、生产数据库或密钥。正式部署需单独配置。游戏原始源码字节不变。
