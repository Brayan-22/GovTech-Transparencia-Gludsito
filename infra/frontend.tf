# Bucket privado con la interfaz estática. Solo lo lee nuestra distribución de CloudFront (OAC).

resource "aws_s3_bucket" "front" {
  bucket        = "${local.name}-front-${local.account_id}"
  force_destroy = true # permite «terraform destroy» aunque tenga archivos
}

resource "aws_s3_bucket_public_access_block" "front" {
  bucket = aws_s3_bucket.front.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_ownership_controls" "front" {
  bucket = aws_s3_bucket.front.id

  rule {
    object_ownership = "BucketOwnerEnforced"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "front" {
  bucket = aws_s3_bucket.front.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

data "aws_iam_policy_document" "front_bucket" {
  statement {
    sid       = "LecturaSoloDesdeNuestraDistribucion"
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.front.arn}/*"]

    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values   = [aws_cloudfront_distribution.site.arn]
    }
  }

  # Con ListBucket, un archivo inexistente responde 404 en vez de 403.
  statement {
    sid       = "ListadoParaResponder404"
    actions   = ["s3:ListBucket"]
    resources = [aws_s3_bucket.front.arn]

    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values   = [aws_cloudfront_distribution.site.arn]
    }
  }
}

resource "aws_s3_bucket_policy" "front" {
  bucket = aws_s3_bucket.front.id
  policy = data.aws_iam_policy_document.front_bucket.json

  depends_on = [aws_s3_bucket_public_access_block.front]
}
