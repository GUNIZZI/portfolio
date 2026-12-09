'use client';

import { useSearchParams } from 'next/navigation';

import type { PostFilterItem } from '../model/postExplorer.types';
import {
    SOURCE_PARAM,
    TAG_PARAM,
    toSelectedOption,
    toSourceList,
    toTagList,
} from '../model/postExplorer.utils';
import PostFilterListView from './PostFilterListView';

interface OwnProps {
    items: PostFilterItem[];
}

/**
 * 주소에 남긴 출처와 태그로 글을 거르는 목록. 주소를 넘기면 같은 목록이 열린다.
 * 주소를 읽는 훅(useSearchParams)을 쓰므로 Suspense 안에 둔다. 밖에 두면 페이지를 미리 그려 둘 수 없다.
 */
export default function PostFilterList({ items }: OwnProps) {
    const params = useSearchParams();
    const sources = toSourceList(items);
    const tags = toTagList(items);

    function hndlSelect(name: string, value: string | null) {
        const url = new URL(window.location.href);
        if (value) url.searchParams.set(name, value);
        else url.searchParams.delete(name);
        // 페이지를 다시 불러오지 않고 주소만 바꾼다. useSearchParams 가 따라 바뀐다
        window.history.replaceState(null, '', url);
    }

    return (
        <PostFilterListView
            items={items}
            sources={sources}
            tags={tags}
            source={toSelectedOption(params.get(SOURCE_PARAM), sources)}
            tag={toSelectedOption(params.get(TAG_PARAM), tags)}
            onSelectSource={(source) => {
                hndlSelect(SOURCE_PARAM, source);
            }}
            onSelectTag={(tag) => {
                hndlSelect(TAG_PARAM, tag);
            }}
        />
    );
}
