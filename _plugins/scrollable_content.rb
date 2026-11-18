# Keep horizontal content keyboard-accessible even without client scripts.
Jekyll::Hooks.register [:pages, :documents], :post_render, priority: :low do |page|
  next unless page.output_ext == ".html"

  # shortcut: these are the renderer's current tags; extend if its markup changes.
  ['<pre>', '<pre class="highlight">', '<table>', '<span class="katex-display">'].each do |tag|
    page.output = page.output.gsub(tag, tag.sub('>', ' tabindex="0">'))
  end
end
