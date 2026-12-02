import type React from "react"
import { useState } from "react"

import type { CardProps } from "./ui/index.js"
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  CircularProgress,
  Divider,
  Input,
  Tooltip,
  mergeClasses,
} from "./ui/index.js"

import type { PasteResponse } from "../../shared/interfaces.js"
import { tst } from "../utils/overrides.js"
import type { UploadProgress } from "../utils/uploader.js"
import { formatSize } from "../utils/utils.js"
import { CopyWidget } from "./CopyWidget.js"
import { QRCodeWidget } from "./QRCodeWidget.js"
import { ChevronDownIcon, InfoIcon } from "./icons.js"

interface UploadedPanelProps extends CardProps {
  isLoading: boolean
  loadingProgress?: UploadProgress
  onCancel?: () => void
  pasteResponse?: PasteResponse
  encryptionKey?: string
  highlightLang?: string
  isUrlPaste?: boolean
}

function withPathPrefix(url: string, prefix: string): string {
  const u = new URL(url)
  u.pathname = prefix + u.pathname
  return u.toString()
}

function makeKeyedUrl(url: string, key?: string): string {
  return key ? `${url}#${key}` : url
}

function makeDecryptionUrl(url: string, key?: string): string {
  return makeKeyedUrl(withPathPrefix(url, "/d"), key)
}

const RAW_URL_FLAGS: { syntax: string; desc: string }[] = [
  { syntax: "?mime=…", desc: "覆盖 Content-Type" },
  { syntax: "?a", desc: "强制下载（Content-Disposition: attachment）" },
  { syntax: ".png", desc: "追加扩展名以提示 MIME 类型" },
  { syntax: "/foo.txt", desc: "为下载文件追加文件名" },
]

const HTML_URL_FLAGS: { syntax: string; desc: string }[] = [
  { syntax: ".svg", desc: "追加扩展名，改为按 SVG 或 XML 渲染" },
  { syntax: "?mime=…", desc: "覆盖渲染页面的 Content-Type" },
]

const DISPLAY_URL_FLAGS: { syntax: string; desc: string }[] = [
  { syntax: "?lang=js", desc: "覆盖语法高亮语言" },
  { syntax: "/foo.txt", desc: "追加文件名——显示在页头，并作为下载文件名" },
]

function InfoTooltip({ children }: { children: React.ReactNode }) {
  return (
    <Tooltip content={<div className="px-1 py-1 text-small max-w-[22rem]">{children}</div>}>
      <button
        type="button"
        aria-label="更多信息"
        className="inline-flex items-center ml-1 text-default-400 hover:text-default-600 focus:outline-none focus-visible:ring-1 focus-visible:ring-default-400 rounded"
      >
        <InfoIcon className="size-3" />
      </button>
    </Tooltip>
  )
}

function UrlTooltip({ desc, flags }: { desc?: React.ReactNode; flags?: { syntax: string; desc: string }[] }) {
  return (
    <InfoTooltip>
      {desc && <div className={flags ? "mb-2" : ""}>{desc}</div>}
      {flags && (
        <>
          <div className="font-medium mb-1">可用参数：</div>
          <div className="flex flex-col gap-1">
            {flags.map((f) => (
              <div key={f.syntax} className="flex flex-row gap-2 items-baseline">
                <code className="font-mono text-xs whitespace-nowrap">{f.syntax}</code>
                <span className="text-xs opacity-80">{f.desc}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </InfoTooltip>
  )
}

export function UploadedPanel({
  isLoading,
  loadingProgress,
  onCancel,
  pasteResponse,
  className,
  encryptionKey,
  highlightLang,
  isUrlPaste,
  ...rest
}: UploadedPanelProps) {
  const copyWidgetClassNames = `${tst}`
  const inputProps = {
    readOnly: true,
    className: "mb-2",
  }
  const [moreOpen, setMoreOpen] = useState<boolean>(false)

  const isEncrypted = Boolean(encryptionKey)
  // language names as the picker offers them, aliases included
  const isMarkdown = highlightLang === "markdown" || highlightLang === "md"
  const isHtml = highlightLang === "html" || highlightLang === "xhtml" || highlightLang === "svg"

  // `hasKey`: the URL carries the decryption key, which is shown in green
  const urlInput = (label: string, value: string, labelExtra?: React.ReactNode, hasKey = false) => {
    const widgetClassNames = hasKey ? `${copyWidgetClassNames} hover:bg-success-100` : copyWidgetClassNames
    return (
      <Input
        {...inputProps}
        label={label}
        labelExtra={labelExtra}
        color={hasKey ? "success" : "default"}
        value={value}
        endContent={
          <div className="flex flex-row">
            <QRCodeWidget className={widgetClassNames} label={label} getContent={() => value} />
            <CopyWidget className={widgetClassNames} getCopyContent={() => value} />
          </div>
        }
      />
    )
  }

  const markdownUrlField = (pasteResponse: PasteResponse) =>
    urlInput(
      "Markdown 链接",
      makeKeyedUrl(withPathPrefix(pasteResponse.url, "/a"), encryptionKey),
      <InfoTooltip>
        按 GitHub 风格 Markdown 渲染（支持代码高亮与 LaTeX）。
        {encryptionKey && " 内容会在浏览器端解密后渲染。"}
      </InfoTooltip>,
      isEncrypted,
    )

  const htmlUrlField = (pasteResponse: PasteResponse) =>
    urlInput(
      "HTML 链接",
      makeKeyedUrl(withPathPrefix(pasteResponse.url, "/h"), encryptionKey),
      <UrlTooltip
        desc={
          <>
            把内容当作网页渲染，显示在沙箱内、页头标注本站名称。原始链接永远不会渲染为
            HTML.
            {encryptionKey && " 内容会在浏览器端解密后渲染。"}
          </>
        }
        flags={HTML_URL_FLAGS}
      />,
      isEncrypted,
    )

  // an encrypted paste's raw content is ciphertext, of little use to most, so it goes under "More"
  const rawUrlField = (pasteResponse: PasteResponse) =>
    urlInput(
      isEncrypted ? "原始链接（已加密）" : "原始链接",
      pasteResponse.url,
      <UrlTooltip
        desc={
          isEncrypted
            ? "直接返回原始内容——由于启用了客户端加密，这里返回的是密文，请用密钥自行解密。"
            : "直接返回原始内容，Content-Type 按推断结果设置。"
        }
        flags={RAW_URL_FLAGS}
      />,
    )

  return (
    <Card classNames={mergeClasses({ base: tst }, { base: className })} {...rest}>
      <CardHeader className="text-2xl pl-4 pb-2">已上传的内容</CardHeader>
      <Divider />
      <CardBody>
        {isLoading ? (
          <div className="w-full flex flex-col items-center justify-center gap-2 py-4">
            <CircularProgress
              aria-label={"加载中…"}
              value={loadingProgress ? (100 * loadingProgress.doneBytes) / Math.max(loadingProgress.totalBytes, 1) : 50}
            />
            {loadingProgress && (
              <span className="text-sm text-foreground-500 tabular-nums">
                已上传 {formatSize(loadingProgress.doneBytes)} / {formatSize(loadingProgress.totalBytes)}
              </span>
            )}
            {onCancel && (
              <Button size="sm" variant="ghost" onPress={onCancel} className="mt-1">
                Cancel
              </Button>
            )}
          </div>
        ) : (
          pasteResponse && (
            <>
              <Input
                {...inputProps}
                label={"展示链接"}
                labelExtra={
                  <UrlTooltip
                    desc={
                      <>
                        适合浏览器查看的页面，带语法高亮。
                        {encryptionKey && (
                          <>
                            {" "}
                            解密密钥位于链接中 <code className="font-mono">#</code> in the URL and is
                            never sent to the server — it stays in the browser for client-side decryption.
                          </>
                        )}
                      </>
                    }
                    flags={DISPLAY_URL_FLAGS}
                  />
                }
                color={encryptionKey ? "success" : "default"}
                className="mb-2"
                value={makeDecryptionUrl(pasteResponse.url, encryptionKey)}
                endContent={
                  <div className="flex flex-row">
                    <QRCodeWidget
                      className={encryptionKey ? `${copyWidgetClassNames} hover:bg-success-100` : copyWidgetClassNames}
                      label={"展示链接"}
                      getContent={() => makeDecryptionUrl(pasteResponse.url, encryptionKey)}
                    />
                    <CopyWidget
                      className={encryptionKey ? `${copyWidgetClassNames} hover:bg-success-100` : copyWidgetClassNames}
                      getCopyContent={() => makeDecryptionUrl(pasteResponse.url, encryptionKey)}
                    />
                  </div>
                }
              />
              {isMarkdown && markdownUrlField(pasteResponse)}
              {isHtml && htmlUrlField(pasteResponse)}
              {!isEncrypted && rawUrlField(pasteResponse)}
              {urlInput(
                "管理链接",
                pasteResponse.manageUrl,
                <InfoTooltip>之后用这个链接更新或删除内容，请妥善保管。</InfoTooltip>,
              )}
              <Input {...inputProps} label={"有效期"} value={new Date(pasteResponse.expireAt).toLocaleString()} />

              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                aria-expanded={moreOpen}
                aria-controls="uploaded-paste-more"
                className={
                  `mt-1 mb-2 flex flex-row items-center gap-1 text-sm text-foreground-500 cursor-pointer ` +
                  `hover:text-foreground-700 select-none focus:outline-none focus-visible:ring-1 focus-visible:ring-default-400 rounded ${tst}`
                }
              >
                <ChevronDownIcon aria-hidden="true" className={`w-4 h-4 ${tst} ${moreOpen ? "" : "-rotate-90"}`} />
                <span>更多</span>
              </button>

              {moreOpen && (
                <div id="uploaded-paste-more">
                  {!isMarkdown && markdownUrlField(pasteResponse)}
                  {!isHtml && htmlUrlField(pasteResponse)}
                  {isEncrypted && rawUrlField(pasteResponse)}
                  {!isEncrypted &&
                    isUrlPaste &&
                    urlInput(
                      "短链跳转链接",
                      withPathPrefix(pasteResponse.url, "/u"),
                      <InfoTooltip>内容本身是一个 URL——此接口会 302 跳转到它。</InfoTooltip>,
                    )}
                  {urlInput(
                    "元数据链接",
                    withPathPrefix(pasteResponse.url, "/m"),
                    <InfoTooltip>
                      以 JSON 返回元数据（大小、时间、文件名、加密方案等）。
                    </InfoTooltip>,
                  )}
                </div>
              )}
            </>
          )
        )}
      </CardBody>
    </Card>
  )
}
