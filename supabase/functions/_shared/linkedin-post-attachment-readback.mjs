const imageUrn = /^urn:li:image:[A-Za-z0-9_-]+$/;
const mediaUrn = /^urn:li:(image|document|video):[A-Za-z0-9_-]+$/;

export function readLinkedInPostAttachments(post) {
  const unknown = { format: 'UNKNOWN', asset_urns: [] };
  if (!post || post.lifecycleState?.toUpperCase?.() !== 'PUBLISHED') return unknown;

  const content = post.content;
  if (content == null) return { format: 'TEXT', asset_urns: [] };
  if (typeof content !== 'object' || Array.isArray(content) || Object.keys(content).length !== 1) return unknown;

  const mediaId = content.media?.id;
  if (typeof mediaId === 'string') {
    const kind = mediaUrn.exec(mediaId)?.[1];
    if (kind) return { format: kind.toUpperCase(), asset_urns: [mediaId] };
    return unknown;
  }

  const images = content.multiImage?.images;
  if (!Array.isArray(images) || images.length < 2 || images.length > 20) return unknown;
  const ids = images.map(image => image?.id);
  if (!ids.every(id => typeof id === 'string' && imageUrn.test(id)) || new Set(ids).size !== ids.length) return unknown;
  return { format: 'MULTI_IMAGE', asset_urns: ids };
}
