'use client';

import {useEffect, useRef, useState} from 'react';
import {useSearchParams} from 'next/navigation';
import {Copy, Download, ExternalLink, Facebook, Image as ImageIcon, Instagram, MessageCircle, Upload} from 'lucide-react';
import {api} from './AdminShell';
import InstagramTemplate from './InstagramTemplate';
import {GRAPHIC_FORMATS,graphicKindForContent,renderSocialGraphic,shortenGraphicText,type GraphicFormat} from '../../lib/social-graphic';
import {FACEBOOK_PAGE_COMPOSER, promotionCaption, promotionChannel, promotionPath, type PromotionChannel, type PromotionItem} from '../../lib/social-promotion';

type Article = PromotionItem;
type PhotoSource = string | File;
type Photo = {source: PhotoSource; url: string; width: number; height: number};
const maxBytes = 20 * 1024 * 1024;
const allowedImages = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

// Images are decoded locally, and non-JPEG covers are converted to a
// downloadable JPEG. No image is uploaded or written to the media library.
async function preparePhoto(blob: Blob) {
  if (!blob.size || blob.size > maxBytes || !allowedImages.includes(blob.type)) {
    throw new Error('Choose a JPEG, PNG or WebP image up to 20 MB.');
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const width = img.naturalWidth;
    const height = img.naturalHeight;
    // Preserve the generated full-resolution 1080 × 1350 quiz image.
    if (blob.type === 'image/jpeg') return {blob, width, height};
    const scale = Math.min(1, 1920 / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to prepare this image.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const jpeg = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(value => value ? resolve(value) : reject(new Error('Unable to prepare this image.')), 'image/jpeg', 0.92);
    });
    return {blob: jpeg, width: canvas.width, height: canvas.height};
  } finally {
    URL.revokeObjectURL(url);
  }
}

function ContentPostComposer() {
  const params = useSearchParams();
  const fromArticle = params.get('article');
  const fromQuiz = params.get('quiz');
  const fromNews = params.get('news');
  const requestedPlatform = promotionChannel(params.get('platform'));
  const [articles, setArticles] = useState<Article[]>([]);
  const [articleId, setArticleId] = useState('');
  const [caption, setCaption] = useState('');
  const [platform, setPlatform] = useState<PromotionChannel>(requestedPlatform);
  const PlatformIcon = platform === 'facebook' ? Facebook : platform === 'whatsapp' ? MessageCircle : Instagram;
  const [file, setFile] = useState<File | null>(null);
  const [imageMode,setImageMode]=useState<'branded'|'original'>('branded');
  const [format,setFormat]=useState<GraphicFormat>('feed');
  const [graphicFits,setGraphicFits]=useState(true);
  const graphicRef=useRef<HTMLCanvasElement>(null);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [imageError, setImageError] = useState<{source: PhotoSource; message: string} | null>(null);
  const [error, setError] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const fileInput = useRef<HTMLInputElement>(null);
  const captionInput = useRef<HTMLTextAreaElement>(null);
  const selected = articles.find(article => article.id === articleId);
  const source = imageMode==='original' ? (file || selected?.cover || '') : '';
  const dims=GRAPHIC_FORMATS[format];
  const graphicKind=graphicKindForContent(selected?.kind);
  const graphicTitle=shortenGraphicText(selected?.title||'',160);
  const graphicMessage=selected?.kind==='quiz'?shortenGraphicText(selected.description,180):'';
  const graphicCta=selected?.kind==='quiz'?'PLAY THE QUIZ':'READ THE FULL STORY';
  const drawGraphic=()=>graphicRef.current?renderSocialGraphic(graphicRef.current,graphicKind,graphicTitle,graphicMessage,getComputedStyle(document.body).getPropertyValue('--brand').trim(),graphicCta):false;
  const readyPhoto = photo && photo.source === source ? photo : null;
  const failedImage = imageError?.source === source ? imageError.message : '';
  const preparingImage = !!source && !readyPhoto && !failedImage;

  useEffect(()=>{
    let active=true;
    const draw=()=>{if(active&&graphicRef.current)setGraphicFits(drawGraphic());};
    draw();void document.fonts?.ready.then(draw);
    return()=>{active=false};
  },[imageMode,format,graphicKind,graphicTitle,graphicMessage,graphicCta,loading]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.allSettled([api('instagram/quizzes'), api('instagram/content')]).then(([quizzes, stories]) => {
      if (!active) return;
      const items: Article[] = [
        ...(quizzes.status === 'fulfilled' ? quizzes.value.items : []),
        ...(stories.status === 'fulfilled' ? (stories.value.items as Article[]).map(item => item.kind === 'news' ? {...item, id: 'news:' + item.id} : item) : []),
      ];
      setArticles(items);
      const requested = fromQuiz ? 'quiz:' + fromQuiz : fromNews ? 'news:' + fromNews : fromArticle;
      const initial = requested
        ? items.find(article => article.id === requested)
        : items.find(article => article.id === 'quiz:daily') || items.find(article => article.kind === 'quiz');
      setArticleId(initial?.id || '');
      setPlatform(requestedPlatform);
      setCaption(promotionCaption(initial, requestedPlatform));
      setFile(null);
      setImageMode('branded');
      setUploadError('');
      setNotice('');
      if (quizzes.status === 'rejected' && stories.status === 'rejected') {
        setError('Unable to load quizzes, articles and news. Reload this page to try again.');
      } else if (quizzes.status === 'rejected') {
        setError('Unable to load quizzes. You can still create article and news posts.');
      } else if (stories.status === 'rejected') {
        setError('Unable to load articles and news. You can still create quiz posts.');
      } else if (requested && !initial) {
        setError('This item is not available for sharing. Choose another published article, news item or quiz.');
      }
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [fromArticle, fromQuiz, fromNews, requestedPlatform]);

  useEffect(() => {
    setPhoto(null);
    setImageError(null);
    if (!source) return;
    let active = true;
    let previewUrl = '';
    const controller = new AbortController();
    async function prepare() {
      try {
        let blob: Blob;
        if (typeof source === 'string') {
          const response = await fetch(source, {signal: controller.signal, referrerPolicy: 'no-referrer'});
          if (!response.ok) throw new Error('Image is unavailable.');
          blob = await response.blob();
        } else {
          blob = source;
        }
        if (!active) return;
        const prepared = await preparePhoto(blob);
        if (!active) return;
        previewUrl = URL.createObjectURL(prepared.blob);
        setPhoto({source, url: previewUrl, width: prepared.width, height: prepared.height});
      } catch {
        if (active) setImageError({source, message: typeof source === 'string'
          ? 'This cover could not be downloaded. Choose a replacement image from your computer.'
          : 'Unable to read this image. Please choose another JPEG, PNG or WebP.'});
      }
    }
    void prepare();
    return () => {
      active = false;
      controller.abort();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [source]);

  function chooseArticle(id: string) {
    setArticleId(id);
    setCaption(promotionCaption(articles.find(article => article.id === id),platform));
    setFile(null);
    setImageMode('branded');
    setUploadError('');
    setNotice('');
    if (fileInput.current) fileInput.current.value = '';
  }

  function chooseImage(value?: File) {
    if (!value) return;
    setNotice('');
    if (!value.size || value.size > maxBytes || !allowedImages.includes(value.type)) {
      setUploadError('Choose a JPEG, PNG or WebP image up to 20 MB.');
      if (fileInput.current) fileInput.current.value = '';
      return;
    }
    setUploadError('');
    setFile(value);
    setImageMode('original');
  }

  function resetImage() {
    setFile(null);
    if(!selected?.cover)setImageMode('branded');
    setUploadError('');
    setNotice('');
    if (fileInput.current) fileInput.current.value = '';
  }

  async function copyCaption() {
    setNotice('');
    try {
      await navigator.clipboard.writeText(caption);
      setNotice('Caption copied. Paste it into your social post.');
    } catch {
      captionInput.current?.focus();
      captionInput.current?.select();
      setNotice('Caption selected. Press Ctrl+C or Cmd+C to copy it.');
    }
  }

  function downloadImage() {
    if (!selected) return;
    let href='';
    if(imageMode==='branded'){
      if(!drawGraphic()||!graphicRef.current){setGraphicFits(false);return;}
      try{href=graphicRef.current.toDataURL('image/jpeg',0.95)}catch{setNotice('Unable to download the graphic. Try again.');return;}
    }else if(readyPhoto){href=readyPhoto.url;}else{return;}
    const link = document.createElement('a');
    link.href = href;
    link.download = `thecriclens-${selected.slug}${selected.date ? '-' + selected.date : ''}${imageMode==='branded'?'-'+format:''}.jpg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  return <>
    {error && <p className="admin-alert error" role="alert">{error}</p>}
    {loading ? <p className="admin-loading">Loading quizzes and published articles…</p> : (
      <div className="admin-instagram-grid">
        <section className="admin-panel admin-form-panel" aria-labelledby="instagram-compose-title">
          <div className="admin-panel-heading"><h2 id="instagram-compose-title">Create post</h2></div>
          <div className="admin-fields admin-instagram-fields">
            <div className="admin-instagram-article">
              <label htmlFor="instagram-article">Article, news or quiz</label>
              <div className="admin-instagram-article-row">
                <select id="instagram-article" value={articleId} onChange={event => chooseArticle(event.target.value)}>
                  <option value="">Choose an article, news item or quiz</option>
                  <optgroup label="Cricket quizzes">
                    {articles.filter(article => article.kind === 'quiz').map(article => <option key={article.id} value={article.id}>{article.title}</option>)}
                  </optgroup>
                  <optgroup label="Published articles">
                    {articles.filter(article => article.kind !== 'quiz' && article.kind !== 'news').map(article => <option key={article.id} value={article.id}>{article.title}</option>)}
                  </optgroup>
                  <optgroup label="Published cricket news">
                    {articles.filter(article => article.kind === 'news').map(article => <option key={article.id} value={article.id}>{article.title}</option>)}
                  </optgroup>
                </select>
                {selected && <a className="admin-instagram-open" href={promotionPath(selected)} target="_blank" rel="noreferrer" aria-label="Open content in a new tab" title="Open content"><ExternalLink size={16} aria-hidden="true"/></a>}
              </div>
            </div>
            <label>Promotion channel<select value={platform} onChange={e=>{const next=promotionChannel(e.target.value);setPlatform(next);setCaption(promotionCaption(selected,next));setNotice('')}}><option value="instagram">Instagram</option><option value="facebook">Facebook</option><option value="whatsapp">WhatsApp</option></select></label>
            <label>Caption
              <textarea ref={captionInput} value={caption} onChange={event => {setCaption(event.target.value); setNotice('');}} rows={8} maxLength={2200} disabled={!selected} aria-describedby="instagram-character-count"/>
              <small id="instagram-character-count" className="admin-instagram-count">{caption.length} / 2,200 characters</small>
            </label>
            <label>Image style<select value={imageMode} disabled={!selected} onChange={e=>{setImageMode(e.target.value as 'branded'|'original');setNotice('')}}><option value="branded">Branded headline graphic</option><option value="original">Original cover or uploaded image</option></select></label>
            {imageMode==='branded'&&<label>Image format<select value={format} onChange={e=>setFormat(e.target.value as GraphicFormat)}><option value="feed">Portrait feed (1080 × 1350)</option><option value="square">Square feed (1080 × 1080)</option><option value="story">Story / Reel cover (1080 × 1920)</option></select></label>}
            {imageMode==='branded'&&!graphicFits&&<p className="admin-alert error" role="alert">The headline is too long for this format. Choose a taller format or create a custom graphic with a shorter headline.</p>}
            {imageMode==='original'&&<div className="admin-instagram-upload">
              <input ref={fileInput} className="sr-only" id="instagram-image" type="file" accept="image/jpeg,image/png,image/webp" disabled={!selected} aria-describedby="instagram-image-hint" onChange={event => chooseImage(event.target.files?.[0])}/>
              <label htmlFor="instagram-image" className="admin-instagram-drop">
                <Upload size={17} aria-hidden="true"/>
                <span><strong>{selected?.cover ? 'Use your own image (optional)' : 'Choose a post image'}</strong>
                  <small>{file?.name || (selected?.kind === 'quiz' ? 'Using the generated quiz graphic' : selected?.cover ? 'Using the selected article cover' : 'JPEG, PNG or WebP')}</small>
                </span>
              </label>
              <small id="instagram-image-hint">Up to 20 MB. Your file stays on your device.</small>
              {file && <button type="button" className="admin-inline-link" onClick={resetImage}>{selected?.cover ? 'Use original image' : 'Remove image'}</button>}
              {uploadError && <p className="admin-alert error" role="alert">{uploadError}</p>}
            </div>}
            <div className="admin-button-row">
              <button type="button" className="admin-primary" disabled={!selected||(imageMode==='branded'?!graphicFits:!readyPhoto)} onClick={downloadImage}>
                <Download size={16} aria-hidden="true"/>{preparingImage ? 'Preparing image…' : 'Download image'}
              </button>
              <button type="button" className="admin-secondary" disabled={!selected || !caption.trim()} onClick={copyCaption}>
                <Copy size={15} aria-hidden="true"/>Copy caption
              </button>
              {platform === 'facebook' && <a className="admin-secondary" href={FACEBOOK_PAGE_COMPOSER} target="_blank" rel="noopener noreferrer">
                <Facebook size={16} aria-hidden="true"/>Open Facebook Page <ExternalLink size={14} aria-hidden="true"/>
              </a>}
            </div>
            {notice && <p className="admin-help" role="status">{notice}</p>}
            <p className="admin-help">{platform === 'facebook' ? 'Copy the caption, optionally download the image, then open the Page composer. The Cricket Lens is preselected; paste, attach and publish or schedule there. Nothing is posted automatically.' : platform === 'instagram' ? 'Attach the image and paste the caption in Instagram. Use the tracked URL in your bio or a Story link sticker.' : 'Copy the caption and optionally download the image to share on WhatsApp.'} Only share images you have permission to publish on social media.</p>
          </div>
        </section>
        <section className="admin-panel admin-form-panel" aria-labelledby="instagram-preview-title">
          <div className="admin-panel-heading"><h2 id="instagram-preview-title"><PlatformIcon size={16} aria-hidden="true"/>Post preview</h2>
            {selected&&imageMode==='branded'?<span>{dims.width} × {dims.height} · JPG</span>:readyPhoto&&<span>{readyPhoto.width} × {readyPhoto.height} · JPG</span>}
          </div>
          <div className="admin-instagram-preview-body">
            <div className="admin-instagram-preview-card">
              <div className="admin-instagram-preview-account">
                <span className="admin-instagram-avatar"><PlatformIcon size={18} aria-hidden="true"/></span>
                <strong>The Cricket Lens</strong>
              </div>
              {selected&&imageMode==='branded'?<canvas ref={graphicRef} width={dims.width} height={dims.height} role="img" aria-label={selected.title+' branded graphic'} style={{display:'block',width:'100%',height:'auto',aspectRatio:dims.width+' / '+dims.height}}/>:readyPhoto ? <img src={readyPhoto.url} alt={selected?.title || 'Post image'} className="admin-instagram-photo"/> : (
                <div className="admin-instagram-placeholder"><ImageIcon size={25} aria-hidden="true"/>
                  <span>{preparingImage ? 'Preparing your image…' : failedImage || 'Your post image will appear here'}</span>
                </div>
              )}
              <p className={caption ? 'admin-instagram-caption' : 'admin-instagram-caption empty'}>{caption || 'Choose an article, news item or quiz to start your post.'}</p>
            </div>
          </div>
        </section>
      </div>
    )}
  </>;
}

export default function InstagramComposer() {
  const params = useSearchParams();
  const fromArticle = params.get('article');
  const fromQuiz = params.get('quiz');
  const fromNews = params.get('news');
  
  const [mode, setMode] = useState<'custom' | 'content'>( 'content' );
  const [openedContent, setOpenedContent] = useState(true);
  const [excludeTests,setExcludeTests]=useState(false);const [trackingNotice,setTrackingNotice]=useState('');
  useEffect(()=>{try{setExcludeTests(localStorage.getItem('criclens-exclude-analytics')==='1')}catch{}},[]);
  function changeTracking(value:boolean){try{if(value)localStorage.setItem('criclens-exclude-analytics','1');else localStorage.removeItem('criclens-exclude-analytics');setExcludeTests(value);setTrackingNotice('Saved for this browser. Reload open public website tabs for the setting to take effect.')}catch{setTrackingNotice('Browser storage is unavailable. The change was not saved.')}}

  useEffect(() => {
    if (fromArticle || fromQuiz || fromNews) {
      setMode('content');
      setOpenedContent(true);
    }
  }, [fromArticle, fromQuiz, fromNews]);

  return <>
    <div className="admin-page-heading">
      <div><h1>Social promotion</h1><p>Prepare branded cricket posts and tracked captions for Instagram, Facebook and WhatsApp.</p></div>
      <a className="admin-primary" href={FACEBOOK_PAGE_COMPOSER} target="_blank" rel="noopener noreferrer"><Facebook size={17} aria-hidden="true"/> Create Facebook Page post <ExternalLink size={14} aria-hidden="true"/></a>
    </div>
    <section className="admin-panel admin-form-panel" style={{padding:16,marginBottom:16}}><label style={{display:'flex',gap:10,alignItems:'center'}}><input type="checkbox" checked={excludeTests} onChange={e=>changeTracking(e.target.checked)}/> Exclude this browser’s website tests from analytics</label><p className="admin-help">Applies to new page loads in this browser only. Existing Analytics reports are unchanged.</p>{trackingNotice&&<p role="status" className="admin-help">{trackingNotice}</p>}</section>
    <div className="admin-page-tabs" role="group" aria-label="Post type">
      <button type="button" className={mode === 'custom' ? 'active' : ''} aria-pressed={mode === 'custom'} onClick={() => setMode('custom')}>Custom branded post</button>
      <button type="button" className={mode === 'content' ? 'active' : ''} aria-pressed={mode === 'content'} onClick={() => {setMode('content'); setOpenedContent(true);}}>Article, news or quiz post</button>
    </div>
    <div hidden={mode !== 'custom'}><InstagramTemplate/></div>
    {openedContent && <div hidden={mode !== 'content'}><ContentPostComposer/></div>}
  </>;
}
