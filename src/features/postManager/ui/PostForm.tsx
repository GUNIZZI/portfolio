'use client';

import { useId, useLayoutEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import type { z } from 'zod';

import {
    createPostAction,
    discardPostImageAction,
    updatePostAction,
} from '@/entities/post/actions/post.actions';
import { PostContentSchema, type PostContentType } from '@/entities/post/model/post.schemas';
import { POST_SAVE_STATUS, type PostEditorData } from '@/entities/post/model/post.types';
import { Button } from '@/shared/ui/button/button';
import ChipListField from '@/shared/ui/chipListField/ChipListField';
import { FieldError } from '@/shared/ui/field/field';
import Panel from '@/shared/ui/panel/Panel';
import { Separator } from '@/shared/ui/separator/separator';
import { Switch } from '@/shared/ui/switch/switch';
import TextField from '@/shared/ui/textField/TextField';
import TiptapEditor from '@/shared/ui/tiptapEditor/TiptapEditor';
import { useToast } from '@/shared/ui/toast/ToastProvider';
import { markAdminChanged } from '@/shared/util/adminFreshness';
import { IMAGE_ACCEPT, type UploadedImage } from '@/shared/util/image';
import { useImageUpload } from '@/shared/util/useImageUpload';

import {
    IMAGE_UPLOAD_TARGET,
    MANAGER_MESSAGE,
    POST_MANAGER_ROUTE,
} from '../model/postManager.constants';
import PostDeleteButton from './PostDeleteButton';

/** 폼이 갖는 값. 저장할 내용과 같은 모양이다. 스키마가 앞뒤 공백을 떼고 겹친 태그를 줄인다 */
type PostFormValue = z.input<typeof PostContentSchema>;

interface OwnProps {
    /** 고칠 글. 페이지가 읽어 넘긴다. 등록 화면에서는 null 이다 */
    post: PostEditorData | null;
}

/** 등록 화면의 처음 값. 새 글은 숨김이고 홈 노출이 꺼진 채 시작한다 */
const EMPTY_CONTENT: PostFormValue = {
    title: '',
    summary: '',
    body: '',
    source: '',
    tags: [],
    published: false,
    featured: false,
};

/**
 * 글 등록(S-04) · 수정(S-03) 폼. 저장된 내용이 바뀌면 폼을 새로 만든다.
 * 저장하고 돌아왔을 때 저장하기 전의 값을 기준으로 삼지 않게 한다.
 */
export default function PostForm({ post }: OwnProps) {
    return <PostFormBody key={JSON.stringify(post)} post={post} />;
}

/**
 * 폼의 본체. react-hook-form 으로 값을 갖고, 검증과 오류 문구는 zod 스키마가 낸다.(docs/architecture.md 4.3절)
 * 규칙에 맞고 고친 내용이 있을 때만 저장할 수 있다.
 * 저장하면 글 목록으로 돌아가 토스트를 띄운다. 취소하거나 나가도 묻지 않고, 고친 내용은 남기지 않는다.
 * 고칠 글이 없으면 등록 폼이다. 빈 값으로 시작하고 삭제 버튼을 두지 않는다.
 */
function PostFormBody({ post }: OwnProps) {
    const [initial] = useState<PostFormValue>(() => post?.content ?? EMPTY_CONTENT);
    const {
        control,
        register,
        handleSubmit,
        reset,
        setValue,
        formState: { errors, isValid, isDirty },
    } = useForm<PostFormValue, unknown, PostContentType>({
        resolver: zodResolver(PostContentSchema),
        // 고칠 때마다, 그리고 포커스가 나갈 때 그 항목을 검증한다
        mode: 'all',
        defaultValues: initial,
    });
    /** 본문에 넣는 이미지. 에디터의 이미지 버튼이 부른다 */
    const bodyUpload = useImageUpload(IMAGE_UPLOAD_TARGET);
    const [isPending, startTransition] = useTransition();
    const router = useRouter();
    const toast = useToast();
    const formId = useId();

    /**
     * 이 화면에서 본문에 올린 이미지의 주소. 화면을 떠날 때 모두 지워 달라고 보낸다.
     * 저장한 글이 쓰는 파일은 서버가 지우지 않는다. 저장하지 않았거나 본문에서 뺀 파일만 지워진다.
     * (docs/plan/admin/posts/README.md 요구사항 10, discardPostImage)
     */
    const uploadedImagesRef = useRef<string[]>([]);

    /** 본문의 이미지를 올리고 주소를 적어 둔다 */
    async function uploadBodyImage(file: File): Promise<UploadedImage | null> {
        const uploaded = await bodyUpload.uploadImage(file);
        if (uploaded) uploadedImagesRef.current.push(uploaded.src);
        return uploaded;
    }

    // 화면을 떠나면 처음 값으로 되돌리고, 올려 두고 쓰지 않은 본문 이미지를 지운다. Next 는 떠난 화면을 지우지 않고 숨겨 두어, 그대로 두면 다시 왔을 때 입력이 남아 있다.
    // (node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md 「Forms, inputs, and state」)
    useLayoutEffect(
        () => () => {
            const list = uploadedImagesRef.current;
            uploadedImagesRef.current = [];
            for (const src of list) void discardPostImageAction(src);
            reset(initial);
        },
        [reset, initial],
    );

    const isPublished = useWatch({ control, name: 'published' });
    const isBlocked = !isDirty || !isValid || bodyUpload.isUploading;

    function hndlPublishedChange(checked: boolean) {
        setValue('published', checked, { shouldDirty: true, shouldValidate: true });
        // 숨기면 홈 노출도 끈다.(docs/plan/admin/posts/README.md 「홈 노출」)
        if (!checked) {
            setValue('featured', false, { shouldDirty: true, shouldValidate: true });
        }
    }

    /** 스키마를 통과한 내용을 받는다 */
    function hndlValid(content: PostContentType) {
        if (isBlocked || isPending) return;

        startTransition(async () => {
            const status = post
                ? await updatePostAction(post.id, content)
                : await createPostAction(content);
            markAdminChanged();
            if (status === POST_SAVE_STATUS.SAVED) {
                toast.success(post ? MANAGER_MESSAGE.SAVED : MANAGER_MESSAGE.CREATED);
                router.push(POST_MANAGER_ROUTE);
                return;
            }
            toast.error(
                status === POST_SAVE_STATUS.NOT_FOUND
                    ? MANAGER_MESSAGE.NOT_FOUND
                    : MANAGER_MESSAGE.FAILED,
            );
        });
    }

    return (
        <Panel className="p-6">
            <form
                aria-label={post ? '글 수정' : '글 등록'}
                onSubmit={(event) => {
                    void handleSubmit(hndlValid)(event);
                }}
                className="flex flex-col gap-8"
            >
                <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2 pb-3">
                        <h2 className="text-2xl font-bold text-strong">글</h2>
                        {post?.createdAtText ? (
                            <span className="text-xs text-muted-foreground">
                                작성일 {post.createdAtText}
                            </span>
                        ) : null}
                    </div>
                    <TextField label="제목" {...register('title')} error={errors.title?.message} />
                    <TextField
                        label="요약"
                        isMultiline
                        {...register('summary')}
                        error={errors.summary?.message}
                    />
                    <div className="flex items-start gap-4">
                        <TextField
                            label="출처"
                            {...register('source')}
                            error={errors.source?.message}
                            className="flex-1"
                        />
                        {/* 입력과 높이를 맞춰 아래쪽에 놓는다 */}
                        <div className="flex min-h-9 items-center gap-2 self-end pb-6">
                            <label
                                htmlFor={`${formId}-published`}
                                className="cursor-pointer text-caption font-medium text-muted-foreground"
                            >
                                공개
                            </label>
                            <Controller
                                control={control}
                                name="published"
                                render={({ field }) => (
                                    <Switch
                                        id={`${formId}-published`}
                                        ref={field.ref}
                                        checked={field.value}
                                        onCheckedChange={hndlPublishedChange}
                                        onBlur={field.onBlur}
                                    />
                                )}
                            />
                        </div>
                        <div className="flex min-h-9 items-center gap-2 self-end pb-6">
                            <label
                                htmlFor={`${formId}-featured`}
                                className="cursor-pointer text-caption font-medium text-muted-foreground"
                            >
                                홈 노출
                            </label>
                            <Controller
                                control={control}
                                name="featured"
                                render={({ field }) => (
                                    <Switch
                                        id={`${formId}-featured`}
                                        ref={field.ref}
                                        // 숨긴 글은 홈에 나오지 않는다
                                        checked={isPublished && field.value}
                                        disabled={!isPublished}
                                        onCheckedChange={field.onChange}
                                        onBlur={field.onBlur}
                                    />
                                )}
                            />
                        </div>
                    </div>
                </div>
                <Controller
                    control={control}
                    name="tags"
                    render={({ field }) => (
                        <ChipListField
                            label="태그"
                            items={field.value ?? []}
                            onChange={field.onChange}
                            min={0}
                            addLabel="태그 이름"
                        />
                    )}
                />
                <Separator />
                <div className="flex flex-col gap-3">
                    <h3 className="text-lg font-semibold">
                        본문
                        <span className="ml-2 text-caption font-normal text-muted-foreground">
                            입력한 내용은 블로그의 글 상세에 표시됩니다.
                        </span>
                    </h3>
                    <Controller
                        control={control}
                        name="body"
                        render={({ field }) => (
                            <TiptapEditor
                                label="본문"
                                value={field.value}
                                onChange={field.onChange}
                                onBlur={field.onBlur}
                                onImageUpload={uploadBodyImage}
                                imageAccept={IMAGE_ACCEPT}
                                className="h-100 md:h-150"
                            />
                        )}
                    />
                    <FieldError>{errors.body?.message ?? bodyUpload.error}</FieldError>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2 py-5">
                    {post ? (
                        <div className="mr-auto">
                            <PostDeleteButton
                                id={post.id}
                                title={post.content.title}
                                size="lg"
                                isLeaving
                            />
                        </div>
                    ) : null}
                    <Button asChild variant="ghost" size="lg">
                        <Link href={POST_MANAGER_ROUTE} className="items-center">
                            취소
                        </Link>
                    </Button>
                    <Button
                        type="submit"
                        size="lg"
                        disabled={isBlocked}
                        isLoading={isPending}
                        className="items-center px-10"
                    >
                        <Save className="size-4.5" aria-hidden="true" />
                        {post ? '저장' : '등록'}
                    </Button>
                </div>
            </form>
        </Panel>
    );
}
