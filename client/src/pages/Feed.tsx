import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import { get, post, del, fileToDataUrl } from '../lib/api';
import { useAuth } from '../store/auth';
import { useT } from '../lib/i18n';

interface Comment { _id: string; text: string; author: { username: string } }
interface Post {
  id: string;
  author: { _id: string; username: string; avatar?: string };
  text: string;
  image?: string;
  leafCount: number;
  leafed: boolean;
  comments: Comment[];
  createdAt: string;
}

export default function Feed() {
  const t = useT();
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [text, setText] = useState('');
  const [image, setImage] = useState('');
  const [busy, setBusy] = useState(false);
  const [commentFor, setCommentFor] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');

  async function load() {
    const { posts } = await get('/posts');
    setPosts(posts);
  }
  useEffect(() => {
    load();
  }, []);

  async function submit() {
    if (!text && !image) return;
    setBusy(true);
    try {
      await post('/posts', { text, image });
      setText('');
      setImage('');
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function toggleLeaf(id: string) {
    const { leafCount, leafed } = await post(`/posts/${id}/leaf`);
    setPosts((ps) => ps.map((p) => (p.id === id ? { ...p, leafCount, leafed } : p)));
  }

  async function addComment(id: string) {
    if (!commentText) return;
    const { post: updated } = await post(`/posts/${id}/comment`, { text: commentText });
    setPosts((ps) => ps.map((p) => (p.id === id ? updated : p)));
    setCommentText('');
    setCommentFor(null);
  }

  async function remove(id: string) {
    await del(`/posts/${id}`);
    setPosts((ps) => ps.filter((p) => p.id !== id));
  }

  return (
    <div>
      <Header title={t('feed')} />
      <div className="p-4">
        <div className="mb-4 rounded-2xl border bg-white p-3">
          <textarea
            className="w-full resize-none outline-none"
            rows={2}
            placeholder={t('shareStep')}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          {image && <img src={image} alt="" className="mt-2 max-h-40 rounded-xl object-cover" />}
          <div className="mt-2 flex items-center justify-between">
            <label className="cursor-pointer text-sm text-grove-600">
              📷 {t('image')}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) setImage(await fileToDataUrl(f));
                }}
              />
            </label>
            <button onClick={submit} disabled={busy} className="rounded-xl bg-grove-500 px-4 py-1.5 text-sm font-bold text-white disabled:opacity-50">
              {t('share')}
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {posts.length === 0 && <p className="text-center text-sm text-slate-400">{t('feedEmpty')}</p>}
          {posts.map((p) => (
            <div key={p.id} className="rounded-2xl border bg-white p-3">
              <div className="mb-2 flex items-center gap-2">
                <Link to={`/u/${p.author.username}`} className="flex h-8 w-8 items-center justify-center rounded-full bg-grove-500 text-sm font-bold text-white">
                  {p.author.avatar ? <img src={p.author.avatar} className="h-8 w-8 rounded-full object-cover" /> : p.author.username[0].toUpperCase()}
                </Link>
                <Link to={`/u/${p.author.username}`} className="text-sm font-semibold">{p.author.username}</Link>
                {p.author._id === user?.id && (
                  <button onClick={() => remove(p.id)} className="ml-auto text-xs text-red-400">{t('delete')}</button>
                )}
              </div>
              {p.text && <p className="mb-2 text-sm">{p.text}</p>}
              {p.image && <img src={p.image} alt="" className="mb-2 max-h-72 w-full rounded-xl object-cover" />}
              <div className="flex items-center gap-4 text-sm">
                <button onClick={() => toggleLeaf(p.id)} className={p.leafed ? 'font-bold text-grove-600' : 'text-slate-500'}>
                  🍃 {p.leafCount}
                </button>
                <button onClick={() => setCommentFor(commentFor === p.id ? null : p.id)} className="text-slate-500">
                  💬 {p.comments.length}
                </button>
              </div>
              {p.comments.length > 0 && (
                <div className="mt-2 space-y-1 border-t pt-2">
                  {p.comments.map((c) => (
                    <p key={c._id} className="text-xs">
                      <span className="font-semibold">{c.author?.username}</span> {c.text}
                    </p>
                  ))}
                </div>
              )}
              {commentFor === p.id && (
                <div className="mt-2 flex gap-2">
                  <input
                    className="flex-1 rounded-lg border px-2 py-1 text-sm"
                    placeholder={t('writeComment')}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                  />
                  <button onClick={() => addComment(p.id)} className="rounded-lg bg-grove-500 px-3 text-sm font-bold text-white">
                    {t('send')}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
