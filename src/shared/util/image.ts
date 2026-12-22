/**
 * 이미지 저장소에 올리는 파일의 제한. 썸네일과 에디터의 본문 이미지가 함께 쓴다.
 * (docs/plan/admin/README.md 「등록 · 수정」 · docs/plan/admin/posts/README.md 「등록 · 수정」)
 */
export const IMAGE_RULE = {
    /** 올릴 수 있는 형식. PNG · JPG · WebP */
    CONTENT_TYPES: ['image/png', 'image/jpeg', 'image/webp'],
    /** 올릴 수 있는 크기. 5MB */
    MAX_BYTES: 5 * 1024 * 1024,
    /** 올릴 때 줄이는 크기. 긴 변이 이 값(px)을 넘으면 이 값에 맞춰 줄인다.(docs/plan/admin/README.md 요구사항 31) */
    MAX_SIDE: 1000,
} as const;

/** 파일을 고르는 창이 받는 형식. `image/png,image/jpeg,image/webp` */
export const IMAGE_ACCEPT = IMAGE_RULE.CONTENT_TYPES.join(',');

/** 이미지 저장소(Vercel Blob)의 공개 주소가 끝나는 호스트. 앞에 저장소의 id 가 붙는다 */
export const IMAGE_HOST_SUFFIX = '.public.blob.vercel-storage.com';

/** 고른 파일이 제한에 맞지 않거나 올리지 못했을 때의 문구.(docs/plan/admin/wireframe.html S-02 「오류 문구」) */
export const IMAGE_ERROR = {
    TYPE: 'PNG · JPG · WebP 파일만 올릴 수 있습니다.',
    SIZE: '5MB 이하의 파일만 올릴 수 있습니다.',
    UPLOAD: '파일을 올리지 못했습니다. 다시 시도해 주세요.',
} as const;

/** 올린 파일. 대체 텍스트는 호출하는 쪽이 따로 입력받는다 */
export interface UploadedImage {
    /** 이미지 저장소의 주소 */
    src: string;
    /** 가로 · 세로 크기. 줄인 뒤의 값이다 */
    width: number;
    height: number;
}

/**
 * 이미지 저장소의 주소인가. https 이고 호스트가 저장소의 것일 때만 참이다
 * @param src - 견줄 주소. 주소가 아니어도 던지지 않는다
 */
export function isStoredImageSrc(src: string | undefined): boolean {
    if (!src || !URL.canParse(src)) {
        return false;
    }
    const url = new URL(src);
    return url.protocol === 'https:' && url.hostname.endsWith(IMAGE_HOST_SUFFIX);
}

/**
 * 고른 파일이 제한에 맞는지 본다
 * @returns 맞지 않으면 보여 줄 오류 문구, 맞으면 null
 */
export function toImageFileError(file: Pick<File, 'type' | 'size'>): string | null {
    const types: readonly string[] = IMAGE_RULE.CONTENT_TYPES;
    if (!types.includes(file.type)) {
        return IMAGE_ERROR.TYPE;
    }
    if (file.size > IMAGE_RULE.MAX_BYTES) {
        return IMAGE_ERROR.SIZE;
    }
    return null;
}

/**
 * 원본 비율을 유지하면서 긴 변이 제한을 넘지 않도록 조정한 크기를 반환한다.(docs/plan/admin/README.md 요구사항 31)
 * @returns 줄인 가로 · 세로. 제한보다 작으면 원래 크기 그대로다
 */
export function toResizedSize(width: number, height: number): { width: number; height: number } {
    const scale = Math.min(1, IMAGE_RULE.MAX_SIDE / Math.max(width, height));
    return {
        width: Math.max(1, Math.round(width * scale)),
        height: Math.max(1, Math.round(height * scale)),
    };
}

/** 이미지 형식에 맞는 확장자 */
const IMAGE_EXTENSION: Record<string, string> = {
    'image/webp': 'webp',
    'image/png': 'png',
    'image/jpeg': 'jpg',
};

/**
 * 이미지 저장소에 올릴 경로를 만든다. 영문 · 숫자 · 줄표 · 밑줄이 아닌 글자는 줄표로 바꾼다.
 * 확장자는 올리는 형식을 따른다. 크기를 줄이면서 형식이 바뀌기 때문이다.
 * 같은 이름이 겹치지 않게 하는 것은 저장소가 한다.(entity 의 repositories 가 가진 createImageUploadToken)
 * @param folder - 저장소에서 파일을 두는 폴더. `projects`
 * @param fileName - 고른 파일의 이름
 * @param contentType - 올리는 파일의 형식
 */
export function toImagePathname(folder: string, fileName: string, contentType: string): string {
    const baseName = fileName.replace(/\.[^.]*$/, '').replace(/[^A-Za-z0-9_-]+/g, '-');
    const extension = IMAGE_EXTENSION[contentType] ?? 'png';
    return `${folder}/${baseName}.${extension}`;
}
