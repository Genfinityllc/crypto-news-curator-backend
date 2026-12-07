const { createClient } = require('@supabase/supabase-js');
const logger = require('../utils/logger');
const { generateAISummary } = require('../services/aiService');

// Load environment variables
require('dotenv').config();

// Supabase configuration
const supabaseUrl = process.env.SUPABASE_URL?.trim();
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY?.trim();
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

// Use service role key for server-side operations (deletions, admin tasks)
// Use anon key for client-side operations 
const supabaseKey = supabaseServiceKey || supabaseAnonKey;

let supabase = null;

/**
 * Initialize Supabase client
 */
function initializeSupabase() {
  const keyType = supabaseServiceKey ? 'SERVICE_ROLE' : 'ANON';
  logger.info(`Checking Supabase config: URL=${supabaseUrl ? 'present' : 'missing'}, Key=${supabaseKey ? 'present (' + keyType + ')' : 'missing'}`);
  if (!supabaseUrl || !supabaseKey) {
    logger.warn('Supabase credentials not found. Using sample data mode.');
    return null;
  }

  try {
    supabase = createClient(supabaseUrl, supabaseKey, {
      db: {
        schema: 'public'
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
    logger.info('Supabase client initialized successfully with schema: public');
    return supabase;
  } catch (error) {
    logger.error('Error initializing Supabase client:', error.message);
    return null;
  }
}

/**
 * Test Supabase connection
 */
async function testSupabaseConnection() {
  try {
    if (!supabase) {
      supabase = initializeSupabase();
    }

    if (!supabase) {
      return false;
    }

    // Test connection by fetching a single row
    const { data, error } = await supabase
      .from('articles')
      .select('id')
      .limit(1);

    if (error) {
      logger.error('Supabase connection test failed:', error.message);
      return false;
    }

    logger.info('Supabase connection test successful');
    return true;
  } catch (error) {
    logger.error('Supabase connection test error:', error.message);
    return false;
  }
}

/**
 * Get Supabase client
 */
function getSupabaseClient() {
  if (!supabase) {
    supabase = initializeSupabase();
  }
  return supabase;
}

/**
 * Transform RSS article data to Supabase schema
 */
async function transformArticleForSupabase(articleData) {
  const title = articleData.title || 'Untitled';
  const content = articleData.content || articleData.summary || 'No content available';
  
  // Generate AI summary if content is available
  let aiSummary = null;
  if (content.length > 100) {
    try {
      aiSummary = await generateAISummary(title, content);
    } catch (error) {
      logger.warn('Failed to generate AI summary, using fallback:', error.message);
    }
  }
  
  return {
    title,
    content,
    summary: articleData.summary || content.substring(0, 200),
    ai_summary: aiSummary,
    // The feed's own picture, when it has one. Left out when it has none so a
    // later run never wipes a picture that was found some other way.
    ...(articleData.cover_image && /^https?:\/\//.test(articleData.cover_image)
      ? { cover_image: articleData.cover_image }
      : {}),
    url: articleData.url,
    source: articleData.source || 'Unknown',
    author: articleData.author,
    published_at: articleData.published_at || new Date().toISOString(),
    category: articleData.category || 'general',
    network: articleData.network || 'General',
    tags: articleData.tags || [],
    sentiment: articleData.sentiment || 'neutral',
    impact: articleData.impact || 'medium',
    is_breaking: articleData.is_breaking || articleData.isBreaking || false,
    is_verified: articleData.is_verified || true,
    view_count: articleData.view_count || 0,
    share_count: articleData.share_count || 0,
    metadata: articleData.metadata || {}
  };
}

/**
 * Insert article into Supabase
 */
async function insertArticle(articleData) {
  try {
    const client = getSupabaseClient();
    if (!client) {
      logger.warn('Supabase not available, skipping article insertion');
      return null;
    }

    // Transform the data to match Supabase schema
    const transformedData = await transformArticleForSupabase(articleData);

    // FIXED: Check for duplicates first, then insert only if new
    const { data: existingArticle } = await client
      .from('articles')
      .select('id')
      .eq('url', transformedData.url)
      .single();
      
    if (existingArticle) {
      logger.info(`Article already exists, skipping: ${transformedData.title?.substring(0, 50)}...`);
      return null;
    }
    
    const { data, error } = await client
      .from('articles')
      .insert([transformedData])
      .select();

    if (error) {
      logger.error('Error inserting article:', error.message);
      logger.error('Error code:', error.code);
      logger.error('Error details:', error.details);
      logger.error('Article data keys:', Object.keys(transformedData));
      return null;
    }

    logger.info(`Article inserted successfully: ${data[0].id}`);
    return data[0];
  } catch (error) {
    logger.error('Error inserting article:', error.message);
    return null;
  }
}

/**
 * Get articles from Supabase
 */
async function getArticles(options = {}) {
  try {
    const client = getSupabaseClient();
    if (!client) {
      logger.warn('Supabase not available, returning sample data');
      return { data: [], count: 0 };
    }

    let query = client
      .from('articles')
      .select('*', { count: 'exact' });

    // How far back to look: longer for the clients (../data/clients.js),
    // 4 days for general news.
    const { isClientNetwork, CLIENT_RETENTION_DAYS, GENERAL_RETENTION_DAYS } = require('../data/clients');
    const isClientQuery = options.clientNetworks || isClientNetwork(options.network);
    const days = isClientQuery ? CLIENT_RETENTION_DAYS : GENERAL_RETENTION_DAYS;
    query = query.gte('published_at', new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString());

    if (Array.isArray(options.clientNetworks) && options.clientNetworks.length && !options.network) {
      query = query.in('network', options.clientNetworks);
    }

    // Apply filters
    if (options.network && options.network !== 'all') {
      query = query.eq('network', options.network);
    }

    if (options.category && options.category !== 'all') {
      query = query.eq('category', options.category);
    }

    if (options.isBreaking) {
      query = query.eq('is_breaking', true);
    }

    if (options.search) {
      query = query.or(`title.ilike.%${options.search}%,content.ilike.%${options.search}%`);
    }

    // CRITICAL: Filter for articles with real images only
    if (options.onlyWithImages || options.onlyWithImages === 'true') {
      query = query
        .not('cover_image', 'is', null)
        .not('cover_image', 'eq', '')
        .not('cover_image', 'like', '%placeholder%')
        .not('cover_image', 'like', '%placehold.co%')
        .not('cover_image', 'like', '%via.placeholder.com%');
      
      // Handle metadata filters separately with OR logic for null metadata
      query = query.or('metadata->noImageAvailable.is.null,metadata->noImageAvailable.neq.true');
      query = query.or('metadata->excludeFromFeed.is.null,metadata->excludeFromFeed.neq.true');
    }

    // Apply sorting
    if (options.sortBy) {
      switch (options.sortBy) {
        case 'score':
          query = query.order('impact_score', { ascending: false });
          break;
        case 'date':
          query = query.order('published_at', { ascending: false });
          break;
        case 'engagement':
          query = query.order('view_count', { ascending: false });
          break;
        default:
          query = query.order('published_at', { ascending: false });
      }
    } else {
      query = query.order('published_at', { ascending: false });
    }

    // Apply pagination
    if (options.page && options.limit) {
      const from = (options.page - 1) * options.limit;
      const to = from + options.limit - 1;
      query = query.range(from, to);
    }

    const { data, error, count } = await query;

    if (error) {
      logger.error('Error fetching articles:', error.message);
      return { data: [], count: 0 };
    }

    return { data: data || [], count: count || 0 };
  } catch (error) {
    logger.error('Error fetching articles:', error.message);
    return { data: [], count: 0 };
  }
}

/**
 * Get breaking news from Supabase
 */
async function getBreakingNews() {
  try {
    const client = getSupabaseClient();
    if (!client) {
      return [];
    }

    // CRITICAL: Always filter articles older than 4 days
    const fourDaysAgo = new Date();
    fourDaysAgo.setDate(fourDaysAgo.getDate() - 4);

    const { data, error } = await client
      .from('articles')
      .select('*')
      .eq('is_breaking', true)
      .gte('published_at', fourDaysAgo.toISOString())
      .order('published_at', { ascending: false })
      .limit(10);

    if (error) {
      logger.error('Error fetching breaking news:', error.message);
      return [];
    }

    return data || [];
  } catch (error) {
    logger.error('Error fetching breaking news:', error.message);
    return [];
  }
}

/**
 * Get press releases from Supabase
 */
async function getPressReleases() {
  try {
    const client = getSupabaseClient();
    if (!client) {
      return [];
    }

    const { data, error } = await client
      .from('articles')
      .select('*')
      .eq('category', 'press-release')
      .order('published_at', { ascending: false })
      .limit(20);

    if (error) {
      logger.error('Error fetching press releases:', error.message);
      return [];
    }

    return data || [];
  } catch (error) {
    logger.error('Error fetching press releases:', error.message);
    return [];
  }
}

/**
 * Update article engagement
 */
async function updateArticleEngagement(articleId, engagementType) {
  try {
    const client = getSupabaseClient();
    if (!client) {
      return false;
    }

    const { error } = await client
      .from('articles')
      .update({
        [`${engagementType}_count`]: client.rpc('increment', { column: `${engagementType}_count` })
      })
      .eq('id', articleId);

    if (error) {
      logger.error('Error updating engagement:', error.message);
      return false;
    }

    return true;
  } catch (error) {
    logger.error('Error updating engagement:', error.message);
    return false;
  }
}

/**
 * Insert multiple articles in batch with intelligent limit management
 */
async function insertArticlesBatch(articlesData) {
  try {
    logger.info(`🔄 Starting intelligent batch insertion for ${articlesData.length} articles`);
    
    const client = getSupabaseClient();
    if (!client) {
      logger.warn('Supabase not available, skipping batch insertion');
      return [];
    }

    // Use intelligent article manager for insertion with real-time limit enforcement
    const intelligentManager = require('../services/intelligentArticleManager');
    const insertedArticles = await intelligentManager.insertArticlesWithLimits(articlesData);

    logger.info(`✅ Intelligent batch insertion completed: ${insertedArticles.length} articles processed`);
    return insertedArticles;

  } catch (error) {
    logger.error('❌ Error in intelligent batch insertion:', error.message);
    
    // Fallback to original insertion method if intelligent manager fails
    logger.info('🔄 Falling back to original insertion method...');
    try {
      const transformedArticles = await Promise.all(
        articlesData.map(articleData => transformArticleForSupabase(articleData))
      );

      // FIXED: Use INSERT instead of UPSERT to allow article accumulation
      // Only check for duplicates by selecting first, then insert only new ones
      const insertableArticles = [];
      
      for (const article of transformedArticles) {
        const { data: existing } = await client
          .from('articles')
          .select('id')
          .eq('url', article.url)
          .single();
          
        if (!existing) {
          insertableArticles.push(article);
        }
      }
      
      if (insertableArticles.length === 0) {
        return [];
      }
      
      const { data, error } = await client
        .from('articles')
        .insert(insertableArticles)
        .select();

      if (error) {
        logger.error('❌ Fallback insertion also failed:', error.message);
        return [];
      }

      logger.info(`✅ Fallback insertion succeeded: ${data.length} articles`);
      return data;

    } catch (fallbackError) {
      logger.error('❌ Both intelligent and fallback insertion failed:', fallbackError.message);
      return [];
    }
  }
}

/**
 * Upload image to Supabase Storage for permanent hosting
 * Returns a public URL that persists across server restarts
 */
async function uploadImageToStorage(imageBuffer, filename, bucket = 'cover-images') {
  try {
    const client = getSupabaseClient();
    if (!client) {
      logger.warn('Supabase not available for image upload');
      return null;
    }

    // Ensure bucket exists (will fail silently if already exists)
    try {
      const { data: createData, error: createError } = await client.storage.createBucket(bucket, {
        public: true,
        fileSizeLimit: 10485760 // 10MB
      });
      if (createError) {
        // "already exists" is the expected/benign case — log everything else loudly
        const msg = (createError.message || '').toLowerCase();
        if (!msg.includes('already exists') && !msg.includes('duplicate')) {
          logger.error(`Supabase createBucket(${bucket}) failed: ${JSON.stringify(createError)}`);
        }
      } else if (createData) {
        logger.info(`✅ Supabase bucket created: ${bucket}`);
      }
    } catch (bucketError) {
      logger.error(`Supabase createBucket(${bucket}) threw: ${bucketError && bucketError.message ? bucketError.message : JSON.stringify(bucketError)}`);
    }

    // Upload the image
    const { data, error } = await client.storage
      .from(bucket)
      .upload(filename, imageBuffer, {
        contentType: 'image/png',
        cacheControl: '31536000', // 1 year cache
        upsert: true // Overwrite if exists
      });

    if (error) {
      logger.error(`Supabase storage upload failed for bucket=${bucket} file=${filename}: ${JSON.stringify(error)} | message=${error.message || '(no message)'} | statusCode=${error.statusCode || error.status || '(no status)'}`);
      return null;
    }

    // Get the public URL
    const { data: urlData } = client.storage
      .from(bucket)
      .getPublicUrl(filename);

    if (urlData?.publicUrl) {
      logger.info(`✅ Image uploaded to Supabase Storage: ${filename}`);
      return urlData.publicUrl;
    }

    return null;
  } catch (error) {
    logger.error('Error uploading to Supabase Storage:', error.message);
    return null;
  }
}

/**
 * Update article cover image
 */
async function updateArticleCoverImage(articleId, coverImageUrl) {
  try {
    const client = getSupabaseClient();
    if (!client) {
      logger.warn('Supabase not available, skipping cover image update');
      return null;
    }
    
    const { data, error } = await client
      .from('articles')
      .update({ 
        cover_image: coverImageUrl,
        updated_at: new Date().toISOString()
      })
      .eq('id', articleId)
      .select();
      
    if (error) {
      throw error;
    }
    
    return data;
  } catch (error) {
    logger.error(`Error updating cover image for article ${articleId}:`, error.message);
    throw error;
  }
}

// Files in the root of cover-images that the 7-day cleanup never deletes.
const KEEP_FOREVER = /^backdrop_/i;

async function cleanupOldCoverImages(maxAgeDays = 7) {
  try {
    const client = getSupabaseClient();
    if (!client) {
      logger.warn('Supabase not available for cleanup');
      return { deleted: 0, error: null };
    }

    const bucket = 'cover-images';
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - maxAgeDays);

    let totalDeleted = 0;
    let offset = 0;
    const batchSize = 100;

    while (true) {
      const { data: files, error } = await client.storage
        .from(bucket)
        .list('', { limit: batchSize, offset, sortBy: { column: 'created_at', order: 'asc' } });

      if (error) {
        logger.error(`Storage cleanup list error: ${error.message}`);
        return { deleted: totalDeleted, error: error.message };
      }

      if (!files || files.length === 0) break;

      // AI backdrops for the Design Studio (`backdrop_<id>_<time>.png`, see
      // controlNetService) are kept for good (owner 2026-12-07: "We should be
      // storing them ... so they dont expire after 7 days"). Only generated
      // article covers expire.
      const toDelete = files
        .filter(f => f.created_at && new Date(f.created_at) < cutoffDate && !KEEP_FOREVER.test(f.name || ''))
        .map(f => f.name);

      let removed = 0;
      if (toDelete.length > 0) {
        const { error: deleteError } = await client.storage
          .from(bucket)
          .remove(toDelete);

        if (deleteError) {
          logger.error(`Storage cleanup delete error: ${deleteError.message}`);
        } else {
          removed = toDelete.length;
          totalDeleted += removed;
          logger.info(`Deleted ${removed} old cover images (batch at offset ${offset})`);
        }
      }

      // Oldest first: once a batch reaches files newer than the cutoff there
      // is nothing older left. Kept files (backdrops, folders) stay at the
      // front of the list, so the next batch starts after them; deleted ones
      // have moved out of the list.
      if (files.some(f => f.created_at && new Date(f.created_at) >= cutoffDate)) break;
      if (files.length < batchSize) break;
      offset += files.length - removed;
    }

    logger.info(`Storage cleanup complete: deleted ${totalDeleted} cover images older than ${maxAgeDays} days`);
    return { deleted: totalDeleted, error: null };
  } catch (error) {
    logger.error(`Storage cleanup failed: ${error.message}`);
    return { deleted: 0, error: error.message };
  }
}

// Export the admin client for direct access
const supabaseAdmin = getSupabaseClient();

module.exports = {
  initializeSupabase,
  testSupabaseConnection,
  getSupabaseClient,
  supabaseAdmin,  // Direct access to the Supabase client
  insertArticle,
  insertArticlesBatch,
  getArticles,
  getBreakingNews,
  getPressReleases,
  updateArticleEngagement,
  updateArticleCoverImage,
  uploadImageToStorage,  // For permanent image hosting
  cleanupOldCoverImages,
  transformArticleForSupabase
};