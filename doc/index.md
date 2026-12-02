# 粘贴板 Worker

一个运行在 Cloudflare Workers 上的粘贴板。用浏览器打开 {{BASE_URL}} 可以看到完整界面，也可以在终端里用
`curl` 操作。

## 快速开始

```shell
$ curl -Fc='hello, world' {{BASE_URL}}        # 上传文本
$ curl -Fc=@file.txt      {{BASE_URL}}        # 上传文件
$ echo 'hello' | curl -Fc=@- {{BASE_URL}}     # 从标准输入上传
```

返回结果里有可用于分享的 `url`，以及用于更新和删除的 `manageUrl`。

## 命令行客户端

`pb` 默认在客户端加密内容，会记住每次上传的密码和密钥，并支持大文件分片。它需要 `python3`（>= 3.9）以及
`requests`，加密功能还需要 `cryptography`。

```shell
$ curl --create-dirs -o ~/.local/bin/pb {{BASE_URL}}/cli/pb && chmod +x ~/.local/bin/pb
$ pb -h
```

用 `pb p`（即 `pb post`）上传，用 `pb g`（即 `pb get`）获取：

```shell
$ pb p -c 'hello, world'          # 上传文本，加密
$ pb p panty.jpg                  # 上传文件，保留文件名
$ echo 'hello' | pb p -e 2h       # 从标准输入上传，2 小时后过期
$ pb p -u -c 'kawaii'             # 不加密上传，可直接用 curl 读取
$ pb g sCMi                       # 获取内容，用历史记录里的密钥解密
$ pb g {{BASE_URL}}/d/sCMi#<key>  # 任意粘贴链接都可以，接口地址和密钥从链接里解析
$ pb g sCMi --save                # 按服务端提供的文件名保存
```

加密上传会在 `url` 之外额外返回 `decryptionUrl`：请分享后者，因为 `#` 之后的密钥不会发送到服务器，单独用
`url` 只能拿到密文。`pb -h` 会列出 `update`、`delete`、`list` 等全部子命令。

## 更多文档

用法

```shell
$ curl {{BASE_URL}}/doc/curl.md           # curl 完整用法
$ curl {{BASE_URL}}/doc/api.md            # HTTP API 参考
$ curl {{BASE_URL}}/doc/skill.md          # AI 智能体技能说明（简洁，可直接喂给编码助手）
```

细节

```shell
$ curl {{BASE_URL}}/doc/paste-crypto.md   # 加密粘贴的密码学实现
$ curl {{BASE_URL}}/doc/live-crypto.md    # 实时粘贴的密码学实现
$ curl {{BASE_URL}}/doc/tos.md            # 服务条款
```

源码：{{REPO}}
