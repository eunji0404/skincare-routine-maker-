/** 정보를 찾은 웹 페이지 링크. 사이트 이름만 짧게 보여준다. */
export function SourceLinks({ urls }: { urls: string[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4">
      {urls.map((url) => (
        <li key={url}>
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            {new URL(url).hostname.replace(/^www\./, "")}
          </a>
        </li>
      ))}
    </ul>
  );
}
