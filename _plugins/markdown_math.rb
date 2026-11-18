require "kramdown"
require "kramdown-parser-gfm"
require "jektex"

class Kramdown::Parser::MathGFM < Kramdown::Parser::GFM
  def initialize(source, options)
    super
    @block_parsers.insert(@block_parsers.index(:block_math), :latex_block_math)
    @span_parsers.unshift(:latex_math)
  end

  LATEX_BLOCK_MATH = /^#{OPT_SPACE}(\\)?\\\[((?:\\.|[^\\])*?)\\\](\s*?\n)?/m
  define_parser(:latex_block_math, LATEX_BLOCK_MATH)

  def parse_latex_block_math
    # Native $$ escape handling would expose an escaped opener to the span parser.
    return false if @src[1]
    parse_block_math
  end

  LATEX_MATH = /\\(?:\((?<inline>(?:\\.|[^\\])*?)\\\)|\[(?<display>(?:\\.|[^\\])*?)\\\])/m
  define_parser(:latex_math, LATEX_MATH, "\\\\")

  def parse_spans(element, stop_re = nil, parsers = nil, text_type = @text_type, &block)
    # Tables tokenize code before splitting cells; math must keep its pipes and backticks too.
    parsers = [:latex_math, *parsers] if parsers&.include?(:codespan)
    super(element, stop_re, parsers, text_type, &block)
  end

  def parse_latex_math
    if @text_type == :raw_text
      add_text(@src.matched.gsub("|", "&#124;"))
    else
      @tree.children << Kramdown::Element.new(:math, @src[:inline] || @src[:display], nil,
        category: @src[:inline] ? :span : :block, location: @src.current_line_number)
    end
    @src.pos += @src.matched_size
  end
end

# Jekyll loads extra gems for other engine names; reuse its built-in registration.
Kramdown::Converter.add_math_engine(:mathjax) do |_converter, element, _options|
  escape_method(element.options[:category] == :block ? "\\[" : "\\(", element.value, "Markdown")
end
