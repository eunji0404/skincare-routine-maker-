/**
 * 사진을 AI에게 보내기 좋은 크기로 줄인다. 브라우저에서만 쓸 수 있다.
 * 올리브영 캡처처럼 세로로 긴 사진은 그냥 줄이면 글씨가 뭉개지므로
 * 위에서부터 조금씩 겹치게 잘라 여러 장으로 만든다.
 */
const MAX_WIDTH = 1500;
const MAX_HEIGHT = 2000;
const OVERLAP = 120;

export async function preparePhoto(file: File): Promise<Blob[]> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, MAX_WIDTH / image.width);
  const width = Math.round(image.width * scale);
  const height = Math.round(image.height * scale);

  const parts: Blob[] = [];
  for (let top = 0; ; top += MAX_HEIGHT - OVERLAP) {
    const partHeight = Math.min(MAX_HEIGHT, height - top);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = partHeight;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("canvas를 쓸 수 없습니다.");
    // 투명한 배경이 검게 바뀌지 않게 흰색을 먼저 칠한다
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, partHeight);
    context.drawImage(image, 0, -top, width, height);
    parts.push(
      await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error("변환 실패"))),
          "image/jpeg",
          0.8,
        ),
      ),
    );
    if (top + partHeight >= height) break;
  }
  image.close();
  return parts;
}
